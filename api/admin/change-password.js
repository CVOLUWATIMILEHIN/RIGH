import crypto from "crypto";
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, setDoc } from "firebase/firestore";
import {
  ANCHOR_SUPER_ADMINS,
  applyApiSecurityHeaders,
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

    if (!session.valid || !session.email) {
      return sendMaskedError(res, 401, "Session expired or unauthorized. Please sign in again.");
    }

    const newPassword = typeof body.newPassword === "string" ? body.newPassword.trim() : "";
    if (newPassword.length < 8) {
      return sendMaskedError(res, 400, "Password must be at least 8 characters long.");
    }

    const { salt, hash } = hashPasswordScrypt(newPassword);
    const passwordDigest = crypto
      .createHash("sha256")
      .update(`rma_sovereign_salt_2026_v1:${newPassword}`)
      .digest("hex");
    const role = ANCHOR_SUPER_ADMINS.has(session.email)
      ? "Super Admin"
      : session.role === "Super Admin"
      ? "Admin"
      : session.role || "Admin";
    const nowIso = new Date().toISOString();

    const store = readLocalAdminOpsStore();
    const existing = store[session.email] || {};
    const updatePayload = {
      ...existing,
      email: session.email,
      passwordSalt: salt,
      passwordHash: hash,
      passwordDigest,
      role,
      updatedAt: nowIso
    };
    store[session.email] = updatePayload;
    writeLocalAdminOpsStore(store);

    let synced = false;
    const fbIdToken = extractFirebaseIdToken(req, body);
    if (fbIdToken) {
      synced = await upsertFirestoreDocRest(
        FIREBASE_CONFIG.projectId,
        FIREBASE_CONFIG.firestoreDatabaseId,
        "admins",
        session.email,
        updatePayload,
        fbIdToken
      );
    }

    if (!synced) {
      const db = getServerFirestore();
      if (db) {
        try {
          await setDoc(doc(db, "admins", session.email), updatePayload, { merge: true });
        } catch {}
      }
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to update password right now. Please try again.", "ChangePassword", err);
  }
}
