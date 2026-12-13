import crypto from "crypto";
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, setDoc } from "firebase/firestore";
import {
  ANCHOR_SUPER_ADMINS,
  applyApiSecurityHeaders,
  deleteFirestoreDocRest,
  extractBearerToken,
  extractFirebaseIdToken,
  readLocalAdminOpsStore,
  safeJsonParseBody,
  sendMaskedError,
  upsertFirestoreDocRest,
  verifyAdminSessionToken,
  writeLocalAdminOpsStore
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

function hashPasswordScrypt(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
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

    const token = extractBearerToken(req, body);
    const session = verifyAdminSessionToken(token);

    const isSuperAdmin =
      session.valid &&
      session.email &&
      ANCHOR_SUPER_ADMINS.has(session.email);

    if (!isSuperAdmin) {
      return sendMaskedError(res, 403, "Access denied.");
    }

    const fbIdToken = extractFirebaseIdToken(req, body);
    const action = typeof body.action === "string" ? body.action.trim().toLowerCase() : "upsert";
    const targetEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!targetEmail || !targetEmail.includes("@")) {
      return sendMaskedError(res, 400, "Please provide a valid email address.");
    }

    const store = readLocalAdminOpsStore();

    if (action === "delete") {
      if (ANCHOR_SUPER_ADMINS.has(targetEmail)) {
        return sendMaskedError(res, 403, "Cannot remove System Owner account.");
      }
      delete store[targetEmail];
      writeLocalAdminOpsStore(store);
      if (fbIdToken) {
        await deleteFirestoreDocRest(
          FIREBASE_CONFIG.projectId,
          FIREBASE_CONFIG.firestoreDatabaseId,
          "admins",
          targetEmail,
          fbIdToken
        );
      }
      return res.status(200).json({ success: true, email: targetEmail, deleted: true });
    }

    const existing = store[targetEmail] || {};
    const targetFullName =
      typeof body.fullName === "string" && body.fullName.trim()
        ? body.fullName.trim().slice(0, 120)
        : existing.fullName || targetEmail.split("@")[0];
    const targetTeamRole =
      typeof body.teamRole === "string" ? body.teamRole.trim().slice(0, 120) : existing.teamRole;
    const targetPassword = typeof body.password === "string" ? body.password.trim() : "";
    const targetRole =
      typeof body.role === "string" && ["Admin", "Editor", "Viewer (Read Only)"].includes(body.role)
        ? body.role
        : existing.role || "Admin";
    const allowedTabs = Array.isArray(body.allowedTabs)
      ? body.allowedTabs.filter((t) => typeof t === "string").slice(0, 50)
      : existing.allowedTabs;
    const canWrite =
      typeof body.canWrite === "boolean"
        ? body.canWrite
        : typeof existing.canWrite === "boolean"
        ? existing.canWrite
        : true;
    const status =
      body.status === "Suspended" || body.status === "Active"
        ? body.status
        : existing.status || "Active";

    if (!existing.passwordHash && !existing.passwordDigest && targetPassword.length < 6) {
      return sendMaskedError(res, 400, "Please provide a valid email address and password (6+ chars).");
    }
    if (targetPassword && targetPassword.length < 6) {
      return sendMaskedError(res, 400, "Password must be at least 6 characters long.");
    }

    let passwordSalt = existing.passwordSalt;
    let passwordHash = existing.passwordHash;
    let passwordDigest = existing.passwordDigest;

    if (targetPassword) {
      const scrypted = hashPasswordScrypt(targetPassword);
      passwordSalt = scrypted.salt;
      passwordHash = scrypted.hash;
      passwordDigest = crypto
        .createHash("sha256")
        .update(`rma_sovereign_salt_2026_v1:${targetPassword}`)
        .digest("hex");
    }

    const finalRole = ANCHOR_SUPER_ADMINS.has(targetEmail) ? "Super Admin" : targetRole;
    const nowIso = new Date().toISOString();

    const recordPayload = {
      email: targetEmail,
      fullName: targetFullName,
      ...(targetTeamRole ? { teamRole: targetTeamRole } : {}),
      ...(passwordSalt ? { passwordSalt } : {}),
      ...(passwordHash ? { passwordHash } : {}),
      ...(passwordDigest ? { passwordDigest } : {}),
      role: finalRole,
      ...(Array.isArray(allowedTabs) ? { allowedTabs } : {}),
      canWrite,
      status,
      createdBy: existing.createdBy || session.email,
      createdAt: existing.createdAt || nowIso,
      updatedAt: nowIso
    };

    store[targetEmail] = recordPayload;
    writeLocalAdminOpsStore(store);

    let firestoreSynced = false;
    if (fbIdToken) {
      firestoreSynced = await upsertFirestoreDocRest(
        FIREBASE_CONFIG.projectId,
        FIREBASE_CONFIG.firestoreDatabaseId,
        "admins",
        targetEmail,
        recordPayload,
        fbIdToken
      );
    }

    if (!firestoreSynced) {
      const db = getServerFirestore();
      if (db) {
        try {
          await setDoc(doc(db, "admins", targetEmail), recordPayload, { merge: true });
        } catch {}
      }
    }

    return res.status(200).json({
      success: true,
      email: targetEmail,
      role: finalRole,
      allowedTabs,
      canWrite,
      status
    });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to save administrator account right now.", "RegisterOperator", err);
  }
}
