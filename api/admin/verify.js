import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, getDoc } from "firebase/firestore";
import {
  ANCHOR_SUPER_ADMINS,
  applyApiSecurityHeaders,
  extractBearerToken,
  extractFirebaseIdToken,
  fetchFirestoreDocRest,
  readLocalAdminOpsStore,
  safeJsonParseBody,
  sendMaskedError,
  verifyAdminSessionToken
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

    const token = extractBearerToken(req, body);
    const result = verifyAdminSessionToken(token);

    if (!result.valid || !result.email) {
      return res.status(401).json({ valid: false, error: "Session expired or unauthorized. Please sign in again." });
    }

    const cleanEmail = String(result.email).trim().toLowerCase();
    let role = ANCHOR_SUPER_ADMINS.has(cleanEmail) ? "Super Admin" : result.role;
    let allowedTabs = result.allowedTabs;
    let canWrite = result.canWrite;

    if (!ANCHOR_SUPER_ADMINS.has(cleanEmail)) {
      const localOps = readLocalAdminOpsStore();
      let dirData = localOps[cleanEmail] || null;

      if (!dirData) {
        const fbIdToken = extractFirebaseIdToken(req, body);
        if (fbIdToken) {
          dirData = await fetchFirestoreDocRest(
            FIREBASE_CONFIG.projectId,
            FIREBASE_CONFIG.firestoreDatabaseId,
            "admins",
            cleanEmail,
            fbIdToken
          );
        }
      }

      if (!dirData) {
        const db = getServerFirestore();
        if (db) {
          try {
            const snap = await getDoc(doc(db, "admins", cleanEmail));
            if (snap.exists()) dirData = snap.data();
          } catch {}
        }
      }

      if (dirData) {
        if (dirData?.status === "Suspended") {
          return res.status(401).json({
            valid: false,
            suspended: true,
            error: "Session expired or unauthorized. Please sign in again."
          });
        }
        if (dirData?.role && dirData.role !== "Super Admin") role = dirData.role;
        if (Array.isArray(dirData?.allowedTabs)) allowedTabs = dirData.allowedTabs;
        if (typeof dirData?.canWrite === "boolean") canWrite = dirData.canWrite;
      }
    }

    return res.status(200).json({
      valid: true,
      email: cleanEmail,
      role,
      allowedTabs,
      canWrite,
      expiresAt: result.expiresAt,
      user: {
        username: cleanEmail,
        role,
        allowedTabs,
        canWrite,
        expiresAt: result.expiresAt
      }
    });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to verify session right now.", "AdminVerify", err);
  }
}
