import { Resend } from "resend";
import nodemailer from "nodemailer";
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, getDoc, updateDoc } from "firebase/firestore";
import {
  applyApiSecurityHeaders,
  extractFirebaseIdToken,
  fetchFirestoreDocRest,
  readLocalEmailSettingsStore,
  requireAdminRequest,
  safeJsonParseBody,
  sendMaskedError,
  upsertFirestoreDocRest
} from "../_security.js";

const FIREBASE_CONFIG = {
  projectId: "rightmind-african-hub",
  appId: "1:773127969332:web:0234cc96f67ecdcd678861",
  apiKey: process.env.VITE_FIREBASE_API_KEY || "AIzaSyBpRxsFugEu8RwO1PV7AkOPq_xfz8qgc9U",
  authDomain: "rightmind-african-hub.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-e4b5d071-b5f6-4b34-8c74-ef5cd4aa6c65",
  storageBucket: "rightmind-african-hub.firebasestorage.app",
  messagingSenderId: "773127969332"
};

let cachedDb = null;
function getServerFirestore() {
  if (cachedDb) return cachedDb;
  try {
    const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApp();
    cachedDb = initializeFirestore(
      app,
      { ignoreUndefinedProperties: true },
      FIREBASE_CONFIG.firestoreDatabaseId
    );
    return cachedDb;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return sendMaskedError(res, 405, "Request method not allowed.");
  }

  try {
    const body = safeJsonParseBody(req.body);
    if (!body) {
      return sendMaskedError(res, 400, "Invalid request format.");
    }

    const admin = await requireAdminRequest(req, body, FIREBASE_CONFIG.apiKey);
    if (!admin.authorized || !admin.canWrite) {
      return sendMaskedError(res, 401, "Administrator authorization required.");
    }

    const logId = typeof body.logId === "string" ? body.logId.trim() : "";
    if (!logId || !/^[a-zA-Z0-9_.:-]{2,128}$/.test(logId)) {
      return sendMaskedError(res, 400, "Valid email log identifier is required.");
    }

    const db = getServerFirestore();
    const fbIdToken = extractFirebaseIdToken(req, body);

    let logData = null;
    let logRef = null;
    if (fbIdToken) {
      logData = await fetchFirestoreDocRest(
        FIREBASE_CONFIG.projectId,
        FIREBASE_CONFIG.firestoreDatabaseId,
        "email_logs",
        logId,
        fbIdToken
      );
    }
    if (db) {
      logRef = doc(db, "email_logs", logId);
      if (!logData) {
        try {
          const logSnap = await getDoc(logRef);
          if (logSnap.exists()) logData = logSnap.data();
        } catch {}
      }
    }
    if (!logData && body.recipient && body.subject) {
      logData = {
        recipient: String(body.recipient).trim(),
        subject: String(body.subject).trim(),
        body: typeof body.body === "string" ? body.body : String(body.subject).trim()
      };
    }
    if (!logData) {
      return sendMaskedError(res, 404, "Email log record was not found.");
    }

    const localSettings = readLocalEmailSettingsStore() || {};
    let remoteSettings = null;
    if (fbIdToken) {
      remoteSettings = await fetchFirestoreDocRest(
        FIREBASE_CONFIG.projectId,
        FIREBASE_CONFIG.firestoreDatabaseId,
        "settings",
        "email_settings",
        fbIdToken
      );
    }
    if (!remoteSettings && db) {
      try {
        const settingsSnap = await getDoc(doc(db, "settings", "email_settings"));
        if (settingsSnap.exists()) remoteSettings = settingsSnap.data();
      } catch {}
    }
    const pickSetting = (key, fallback = "") => {
      const rVal = typeof remoteSettings?.[key] === "string" ? remoteSettings[key].trim() : "";
      if (rVal && rVal !== "••••••••") return rVal;
      const lVal = typeof localSettings?.[key] === "string" ? localSettings[key].trim() : "";
      if (lVal && lVal !== "••••••••") return lVal;
      return fallback;
    };

    const apiKey = (pickSetting("resendApiKey", "") || process.env.RESEND_API_KEY || "").trim();
    const senderEmail = (pickSetting("senderEmail", "") || process.env.SENDER_EMAIL || "onboarding@resend.dev").trim();
    const senderName = pickSetting("senderName", "Right Minds Africa");
    const replyTo = pickSetting("replyTo", "info@rightmindsafrica.org");
    const smtpUser = (pickSetting("smtpUser", "") || process.env.SMTP_USER || process.env.GMAIL_USER || "").trim();
    const smtpPass = (pickSetting("smtpPass", "") || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
    const smtpHost = (pickSetting("smtpHost", "") || process.env.SMTP_HOST || "smtp.gmail.com").trim();
    const smtpPort = Number(remoteSettings?.smtpPort || localSettings?.smtpPort || process.env.SMTP_PORT || 465);

    const emailBody = logData.body || logData.deliveryResult || logData.subject;

    let success = true;
    let simulated = false;
    let messageId = `SIM-${Date.now()}`;
    let internalErrorMsg = null;

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass }
        });
        const info = await transporter.sendMail({
          from: `"${senderName}" <${smtpUser}>`,
          to: logData.recipient,
          replyTo: replyTo || smtpUser,
          subject: logData.subject,
          text: emailBody
        });
        messageId = info.messageId || `SMTP-${Date.now()}`;
      } catch (smtpErr) {
        console.error("[RetryLog] SMTP failure:", smtpErr?.message || smtpErr);
        if (!apiKey) {
          success = false;
          internalErrorMsg = "Mail server credentials could not deliver to this recipient. Verify your Gmail Address and 16-char App Password in Email Settings.";
        } else {
          internalErrorMsg = "fallback-to-resend";
        }
      }
    }

    if ((!smtpUser || !smtpPass || internalErrorMsg) && apiKey) {
      internalErrorMsg = null;
      const resend = new Resend(apiKey);
      const primaryFrom = `"${senderName}" <${senderEmail}>`;

      try {
        // Deliver strictly to logData.recipient; never redirect to super admin inbox.
        const { data, error } = await resend.emails.send({
          from: primaryFrom,
          to: [logData.recipient],
          subject: logData.subject,
          text: emailBody,
          replyTo
        });
        if (error) {
          throw new Error(error.message || "Provider rejection");
        }
        messageId = data?.id || messageId;
      } catch (primaryErr) {
        const errText = primaryErr?.message || String(primaryErr);
        const isGatewayRestriction =
          errText.includes("You can only send testing emails") ||
          errText.toLowerCase().includes("not verified") ||
          errText.toLowerCase().includes("testing emails") ||
          errText.toLowerCase().includes("domain");
        console.error("[RetryLog] Resend failure:", errText);
        success = false;
        internalErrorMsg = isGatewayRestriction
          ? "External delivery requires a Gmail App Password or verified custom sender domain in Email Settings."
          : "Unable to deliver email to this recipient address.";
      }
    } else if ((!smtpUser || !smtpPass) && !apiKey) {
      simulated = true;
    }

    const nextStatus = success ? "success" : "failed";
    const statusUpdate = {
      status: nextStatus,
      sentTime: new Date().toISOString(),
      deliveryResult: success
        ? `Delivered directly to ${logData.recipient}: ref=${messageId}${simulated ? " (Simulation Mode)" : ""}`
        : internalErrorMsg || "Re-dispatch failed. Please verify mail configuration."
    };

    let updatedViaRest = false;
    if (fbIdToken) {
      updatedViaRest = await upsertFirestoreDocRest(
        FIREBASE_CONFIG.projectId,
        FIREBASE_CONFIG.firestoreDatabaseId,
        "email_logs",
        logId,
        statusUpdate,
        fbIdToken
      );
    }
    if (!updatedViaRest && logRef) {
      try {
        await updateDoc(logRef, statusUpdate);
      } catch {}
    }

    return res.status(200).json({
      success,
      status: nextStatus,
      simulated,
      error: success ? null : internalErrorMsg || "Unable to deliver email. Please check email settings."
    });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to retry email delivery right now.", "RetryEmailLog", err);
  }
}
