import crypto from "crypto";
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, doc, getDoc } from "firebase/firestore";
import {
  ANCHOR_SUPER_ADMINS,
  applyApiSecurityHeaders,
  fetchFirestoreDocRest,
  readLocalAdminOpsStore,
  safeJsonParseBody,
  sendMaskedError,
  signAdminSessionToken,
  signInFirebaseEmailPassword,
  verifyMasterAdminSha256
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

function verifyPasswordScrypt(password, salt, expectedHash) {
  try {
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, "hex");
    if (derivedKey.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedBuf);
  } catch {
    return false;
  }
}

function verifyConfiguredAdminPassword(candidate) {
  const configured = (process.env.ADMIN_PASSWORD || "").trim();
  if (!configured) return false;
  const a = crypto.createHash("sha256").update(String(candidate || "").trim()).digest();
  const b = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

// Generic masked credential failure message to prevent account enumeration
const GENERIC_AUTH_FAILURE = "Invalid credentials. Please check your email and password.";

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

    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const rawPassword = typeof body.password === "string" ? body.password.trim() : "";

    if (!rawEmail || !rawEmail.includes("@") || !rawPassword) {
      return sendMaskedError(res, 400, "Please enter both your email address and password.");
    }

    let matchedRole = null;
    let matchedAllowedTabs = undefined;
    let matchedCanWrite = undefined;
    let matchedFullName = ANCHOR_SUPER_ADMINS.has(rawEmail) ? "Olosunde" : undefined;
    let isSuspended = false;
    let hasCustomPassword = false;

    const evaluateDirectoryDoc = (data, viaFirebasePasswordMatch = false) => {
      if (!data) return;
      if (data?.status === "Suspended") {
        isSuspended = true;
        return;
      }
      if (data?.fullName) {
        matchedFullName = data.fullName;
      }
      hasCustomPassword = Boolean(data?.passwordHash || data?.passwordDigest);

      const scryptMatch =
        data?.passwordHash &&
        data?.passwordSalt &&
        verifyPasswordScrypt(rawPassword, data.passwordSalt, data.passwordHash);

      const candidateDigest = crypto
        .createHash("sha256")
        .update(`rma_sovereign_salt_2026_v1:${rawPassword}`)
        .digest("hex");
      const digestMatch =
        Boolean(data?.passwordDigest) &&
        data.passwordDigest.length === candidateDigest.length &&
        crypto.timingSafeEqual(Buffer.from(data.passwordDigest), Buffer.from(candidateDigest));

      if (
        scryptMatch ||
        digestMatch ||
        viaFirebasePasswordMatch ||
        (ANCHOR_SUPER_ADMINS.has(rawEmail) &&
          !hasCustomPassword &&
          (verifyConfiguredAdminPassword(rawPassword) || verifyMasterAdminSha256(rawPassword)))
      ) {
        matchedRole = ANCHOR_SUPER_ADMINS.has(rawEmail)
          ? "Super Admin"
          : data.role === "Super Admin"
          ? "Admin"
          : data.role || "Admin";
        matchedAllowedTabs = Array.isArray(data.allowedTabs) ? data.allowedTabs : undefined;
        matchedCanWrite = typeof data.canWrite === "boolean" ? data.canWrite : true;
      }
    };

    // 1. Check server-side persistent hashed operator cache (.data/admin_ops.json)
    const localOps = readLocalAdminOpsStore();
    if (localOps[rawEmail]) {
      evaluateDirectoryDoc(localOps[rawEmail], false);
    }

    // 2. Check Firestore via Firebase Auth signInWithPassword -> authenticated REST GET
    // (Honors Firestore rules requiring signed-in user reading admins/{email})
    if (!isSuspended && !matchedRole) {
      const fbSignIn = await signInFirebaseEmailPassword(rawEmail, rawPassword, FIREBASE_CONFIG.apiKey);
      if (fbSignIn.valid && fbSignIn.idToken) {
        const restDoc = await fetchFirestoreDocRest(
          FIREBASE_CONFIG.projectId,
          FIREBASE_CONFIG.firestoreDatabaseId,
          "admins",
          rawEmail,
          fbSignIn.idToken
        );
        if (restDoc) {
          evaluateDirectoryDoc(restDoc, true);
        } else if (ANCHOR_SUPER_ADMINS.has(rawEmail)) {
          matchedRole = "Super Admin";
          matchedCanWrite = true;
        }
      }
    }

    // 3. Fallback unauthenticated client SDK read if rules permit or local dev
    if (!isSuspended && !matchedRole && !hasCustomPassword) {
      const db = getServerFirestore();
      if (db) {
        try {
          const snap = await getDoc(doc(db, "admins", rawEmail));
          if (snap.exists()) {
            evaluateDirectoryDoc(snap.data(), false);
          }
        } catch {}
      }
    }

    // 4. Super Admin configured password / salted SHA-256 verification (when no custom override blocks it)
    if (!isSuspended && !matchedRole && !hasCustomPassword && ANCHOR_SUPER_ADMINS.has(rawEmail)) {
      if (verifyConfiguredAdminPassword(rawPassword) || verifyMasterAdminSha256(rawPassword)) {
        matchedRole = "Super Admin";
        matchedCanWrite = true;
      }
    }

    if (isSuspended || !matchedRole) {
      return sendMaskedError(res, 401, GENERIC_AUTH_FAILURE);
    }

    const { token, expiresAt } = signAdminSessionToken(
      rawEmail,
      matchedRole,
      matchedAllowedTabs,
      matchedCanWrite
    );
    return res.status(200).json({
      success: true,
      email: rawEmail,
      fullName: matchedFullName,
      role: matchedRole,
      allowedTabs: matchedAllowedTabs,
      canWrite: matchedCanWrite,
      token,
      expiresAt,
      user: {
        username: rawEmail,
        fullName: matchedFullName,
        role: matchedRole,
        allowedTabs: matchedAllowedTabs,
        canWrite: matchedCanWrite,
        token,
        expiresAt
      }
    });
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to complete sign-in right now. Please try again.", "AdminLogin", err);
  }
}
