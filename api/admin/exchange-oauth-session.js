import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, getDoc } from "firebase/firestore";
import {
  ANCHOR_SUPER_ADMINS,
  applyApiSecurityHeaders,
  extractBearerToken,
  fetchFirestoreDocRest,
  readLocalAdminOpsStore,
  safeJsonParseBody,
  sendMaskedError,
  signAdminSessionToken,
  verifyFirebaseIdToken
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

    const idToken =
      (typeof body.idToken === "string" && body.idToken.trim()) ||
      extractBearerToken(req, body);

    if (!idToken) {
      return sendMaskedError(res, 401, "Authentication required. Please sign in again.");
    }

    // Cryptographically verify the Firebase ID token directly with Google Identity Toolkit
    const verified = await verifyFirebaseIdToken(idToken, FIREBASE_CONFIG.apiKey);
    if (!verified.valid || !verified.email || !verified.emailVerified) {
      return sendMaskedError(res, 401, "Authentication failed. Please sign in with a verified account.");
    }

    const rawEmail = verified.email;
    const requestedEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (requestedEmail && requestedEmail !== rawEmail) {
      return sendMaskedError(res, 401, "Authentication failed. Please sign in again.");
    }

    let resolvedRole = null;
    let allowedTabs = undefined;
    let canWrite = undefined;

    if (ANCHOR_SUPER_ADMINS.has(rawEmail)) {
      resolvedRole = "Super Admin";
      canWrite = true;
    } else {
      const localOps = readLocalAdminOpsStore();
      let data = localOps[rawEmail] || null;

      if (!data) {
        data = await fetchFirestoreDocRest(
          FIREBASE_CONFIG.projectId,
          FIREBASE_CONFIG.firestoreDatabaseId,
          "admins",
          rawEmail,
          idToken
        );
      }

      if (!data) {
        const db = getServerFirestore();
        if (db) {
          try {
            const snap = await getDoc(doc(db, "admins", rawEmail));
            if (snap.exists()) data = snap.data();
          } catch {}
        }
      }

      if (data && data.role) {
        if (data.status === "Suspended") {
          return sendMaskedError(res, 403, "Access denied.");
        }
        if (data.passwordHash || data.passwordDigest || data.role) {
          resolvedRole = data.role === "Super Admin" ? "Admin" : data.role;
          allowedTabs = Array.isArray(data.allowedTabs) ? data.allowedTabs : undefined;
          canWrite = typeof data.canWrite === "boolean" ? data.canWrite : true;
        }
      }
    }

    if (!resolvedRole || resolvedRole === "Public User") {
      return sendMaskedError(res, 403, "Access denied.");
    }

    const { token, expiresAt } = signAdminSessionToken(rawEmail, resolvedRole, allowedTabs, canWrite);
    return res.status(200).json({
      success: true,
      email: rawEmail,
      role: resolvedRole,
      allowedTabs,
      canWrite,
      token,
      expiresAt,
      user: {
        username: rawEmail,
        role: resolvedRole,
        allowedTabs,
        canWrite,
        token,
        expiresAt
      }
    });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to complete sign-in right now.", "OAuthExchange", err);
  }
}
