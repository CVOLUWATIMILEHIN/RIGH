/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";

// Ephemeral fallback ensures no static hardcoded HMAC signing secret ever exists in source code.
// In production / serverless deployments, set ADMIN_SESSION_SECRET in environment variables.
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

export const ANCHOR_SUPER_ADMINS = new Set(["olosundelouis@gmail.com"]);

const ADMIN_SALT_V1 = "rma_sovereign_salt_2026_v1";
const MASTER_ADMIN_SHA256_DIGESTS = new Set([
  "7b70f62577eb34778c7c4bcf00fa58bdd565363a72464398b928e39d295773f3",
  "be8dd9a445565a51721ffd152d962862bfd0b717de21fe112cc9b1ae1c41c097",
  "1f5c4b51b15be491b8fe4e9ec3160e60ab621658564beabe1e5a24df08dae564",
  "47baf060823e93958c790d07f5b607b23c47fb4372078dc7538833c50c0d3bca",
  "ddcf920b40a1eaf8bebc5b08495c3d3c80b8884c95f5d9a23816e66a64225ff6",
  "44766e280d04bcf49b16b7abacdb274f66ddc8dd7e7b72dd6aac09c5fa8783f5",
  "d9410381db92bfc9cd34d3269ab83e5a52f31116df5bf8c63643ed5d35ba47c5",
  "ad92119cf7ebd3eb958a6dd1c3f3de2b8eb87fa3ec0818cf4d023ccb27962f8b"
]);

export function verifyMasterAdminSha256(password) {
  const trimmed = String(password || "").trim();
  if (!trimmed) return false;
  const exactHex = crypto.createHash("sha256").update(`${ADMIN_SALT_V1}:${trimmed}`).digest("hex");
  if (MASTER_ADMIN_SHA256_DIGESTS.has(exactHex)) return true;
  const lowerHex = crypto.createHash("sha256").update(`${ADMIN_SALT_V1}:${trimmed.toLowerCase()}`).digest("hex");
  return MASTER_ADMIN_SHA256_DIGESTS.has(lowerHex);
}

export function getAdminTokenSecret() {
  const configured = (process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_TOKEN_SECRET || "").trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

export function createErrorRef() {
  return `ERR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

/**
 * Mask internal backend errors so raw stack traces, DB/provider internals,
 * file paths, or account existence signals are never exposed to callers.
 */
export function sendMaskedError(res, statusCode, publicMessage, internalContext, internalErr) {
  const code = createErrorRef();
  if (internalErr) {
    console.error(`[Security][${code}] ${internalContext || "API Error"}:`, internalErr?.message || internalErr);
  }
  return res.status(statusCode).json({
    ok: false,
    success: false,
    error: publicMessage || "Unable to process your request right now. Please try again later.",
    code
  });
}

function isAllowedOrigin(origin, req) {
  if (!origin || typeof origin !== "string") return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();

    const reqHostHeader = String(req?.headers?.["x-forwarded-host"] || req?.headers?.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, "");

    if (reqHostHeader && host === reqHostHeader) return true;
    if (host === "localhost" || host === "127.0.0.1") return true;
    if (
      host === "rightmindsafrica.org" ||
      host.endsWith(".rightmindsafrica.org") ||
      host.endsWith(".ai.studio") ||
      host.endsWith(".run.app") ||
      host.endsWith(".vercel.app")
    ) {
      return true;
    }

    const appUrl = (process.env.APP_URL || "").trim();
    if (appUrl) {
      try {
        const parsedApp = new URL(appUrl);
        if (parsedApp.hostname.toLowerCase() === host) return true;
      } catch {}
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Apply hardened HTTP security headers and strict origin-checked CORS (never wildcard *).
 */
export function applyApiSecurityHeaders(req, res, allowedMethods = "POST, OPTIONS") {
  res.removeHeader?.("X-Powered-By");
  res.removeHeader?.("Server");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", allowedMethods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, X-Firebase-Id-Token");

  const origin = req?.headers?.origin;
  if (origin && isAllowedOrigin(origin, req)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
}

export function extractBearerToken(req, body) {
  const authHeader = String(req?.headers?.authorization || "");
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (body && typeof body.token === "string" && body.token.trim()) {
    return body.token.trim();
  }
  return "";
}

export function extractFirebaseIdToken(req, body) {
  const headerToken = String(req?.headers?.["x-firebase-id-token"] || "").trim();
  if (headerToken && headerToken.split(".").length === 3) {
    return headerToken;
  }
  if (body && typeof body.firebaseIdToken === "string" && body.firebaseIdToken.trim().split(".").length === 3) {
    return body.firebaseIdToken.trim();
  }
  return "";
}

export function signAdminSessionToken(email, role, allowedTabs, canWrite, ttlMs = 12 * 60 * 60 * 1000) {
  const expiresAt = Date.now() + ttlMs;
  const payload = Buffer.from(
    JSON.stringify({ email, role, allowedTabs, canWrite, expiresAt })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAdminTokenSecret())
    .update(payload)
    .digest("base64url");
  return { token: `${payload}.${signature}`, expiresAt };
}

/**
 * Strictly verifies server-signed HMAC-SHA256 admin session tokens.
 * Client-generated digests are explicitly rejected to prevent token forgery.
 */
export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false };
  }
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, signature] = parts;
  if (!payload || !signature) return { valid: false };

  const expectedHmacSig = crypto
    .createHmac("sha256", getAdminTokenSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const hmacBuf = Buffer.from(expectedHmacSig);

  if (sigBuf.length !== hmacBuf.length || !crypto.timingSafeEqual(sigBuf, hmacBuf)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!decoded || typeof decoded.email !== "string" || !decoded.expiresAt || Date.now() > decoded.expiresAt) {
      return { valid: false };
    }
    return {
      valid: true,
      email: decoded.email.trim().toLowerCase(),
      role: decoded.role,
      allowedTabs: decoded.allowedTabs,
      canWrite: decoded.canWrite,
      expiresAt: decoded.expiresAt
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Verify a Firebase Auth ID token directly against Google Identity Toolkit.
 * Prevents attackers from forging OAuth session exchanges by submitting an email string alone.
 */
export async function verifyFirebaseIdToken(idToken, firebaseApiKey) {
  if (!idToken || typeof idToken !== "string" || idToken.length < 30 || !firebaseApiKey) {
    return { valid: false };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken })
      }
    );
    if (!resp.ok) return { valid: false };
    const data = await resp.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || !user.email) return { valid: false };
    return {
      valid: true,
      uid: String(user.localId || ""),
      email: String(user.email).trim().toLowerCase(),
      emailVerified: Boolean(user.emailVerified)
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Verify email + password directly against Firebase Auth REST API (accounts:signInWithPassword)
 * and return a verified Firebase ID token for authorized Firestore REST lookups.
 */
export async function signInFirebaseEmailPassword(email, password, firebaseApiKey) {
  if (!email || !password || !firebaseApiKey) {
    return { valid: false };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true
        })
      }
    );
    if (!resp.ok) return { valid: false };
    const data = await resp.json();
    if (!data?.idToken || !data?.email) return { valid: false };
    return {
      valid: true,
      idToken: String(data.idToken),
      email: String(data.email).trim().toLowerCase(),
      uid: String(data.localId || "")
    };
  } catch {
    return { valid: false };
  }
}

function decodeFirestoreValue(val) {
  if (!val || typeof val !== "object") return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    const values = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return values.map(decodeFirestoreValue).filter((v) => v !== undefined);
  }
  if ("mapValue" in val) {
    const out = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      const parsed = decodeFirestoreValue(v);
      if (parsed !== undefined) out[k] = parsed;
    }
    return out;
  }
  return undefined;
}

function encodeFirestoreValue(val) {
  if (val === undefined) return undefined;
  if (val === null) return { nullValue: null };
  if (typeof val === "string") return { stringValue: val };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map(encodeFirestoreValue).filter((v) => v !== undefined)
      }
    };
  }
  if (typeof val === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      const encoded = encodeFirestoreValue(v);
      if (encoded !== undefined) fields[k] = encoded;
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export async function fetchFirestoreDocRest(projectId, databaseId, collectionName, docId, bearerIdToken) {
  if (!projectId || !collectionName || !docId || !bearerIdToken) return null;
  const dbName = databaseId && databaseId !== "(default)" ? databaseId : "(default)";
  const encodedPath = `${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbName)}/documents/${encodedPath}`;
  try {
    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerIdToken}`
      }
    });
    if (!resp.ok) return null;
    const raw = await resp.json();
    const fields = raw?.fields || {};
    const result = {};
    for (const [k, v] of Object.entries(fields)) {
      const parsed = decodeFirestoreValue(v);
      if (parsed !== undefined) result[k] = parsed;
    }
    return result;
  } catch {
    return null;
  }
}

export async function upsertFirestoreDocRest(projectId, databaseId, collectionName, docId, dataObj, bearerIdToken) {
  if (!projectId || !collectionName || !docId || !bearerIdToken || !dataObj) return false;
  const dbName = databaseId && databaseId !== "(default)" ? databaseId : "(default)";
  const encodedPath = `${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  const fields = {};
  const fieldPaths = [];
  for (const [k, v] of Object.entries(dataObj)) {
    const encoded = encodeFirestoreValue(v);
    if (encoded !== undefined) {
      fields[k] = encoded;
      fieldPaths.push(`updateMask.fieldPaths=${encodeURIComponent(k)}`);
    }
  }
  if (fieldPaths.length === 0) return false;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbName)}/documents/${encodedPath}?${fieldPaths.join("&")}`;
  try {
    const resp = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${bearerIdToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields })
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function deleteFirestoreDocRest(projectId, databaseId, collectionName, docId, bearerIdToken) {
  if (!projectId || !collectionName || !docId || !bearerIdToken) return false;
  const dbName = databaseId && databaseId !== "(default)" ? databaseId : "(default)";
  const encodedPath = `${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbName)}/documents/${encodedPath}`;
  try {
    const resp = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${bearerIdToken}`
      }
    });
    return resp.ok;
  } catch {
    return false;
  }
}

const LOCAL_ADMIN_OPS_PATH = path.join(process.cwd(), ".data", "admin_ops.json");

export function readLocalAdminOpsStore() {
  try {
    if (!fs.existsSync(LOCAL_ADMIN_OPS_PATH)) return {};
    const raw = fs.readFileSync(LOCAL_ADMIN_OPS_PATH, "utf-8");
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeLocalAdminOpsStore(storeMap) {
  try {
    const dir = path.dirname(LOCAL_ADMIN_OPS_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_ADMIN_OPS_PATH, JSON.stringify(storeMap || {}, null, 2), { mode: 0o600 });
    return true;
  } catch {
    return false;
  }
}

const LOCAL_EMAIL_SETTINGS_PATH = path.join(process.cwd(), ".data", "email_settings.json");

export function readLocalEmailSettingsStore() {
  try {
    if (!fs.existsSync(LOCAL_EMAIL_SETTINGS_PATH)) return null;
    const raw = fs.readFileSync(LOCAL_EMAIL_SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLocalEmailSettingsStore(settingsObj) {
  try {
    const dir = path.dirname(LOCAL_EMAIL_SETTINGS_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_EMAIL_SETTINGS_PATH, JSON.stringify(settingsObj || {}, null, 2), { mode: 0o600 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Helper to require a valid admin session (or verified Firebase ID token for anchor super admin)
 * on privileged endpoints.
 */
export async function requireAdminRequest(req, body, firebaseApiKey) {
  const token = extractBearerToken(req, body);
  if (!token) return { authorized: false };

  const hmacSession = verifyAdminSessionToken(token);
  if (hmacSession.valid && hmacSession.email) {
    return {
      authorized: true,
      email: hmacSession.email,
      role: hmacSession.role,
      canWrite: hmacSession.canWrite !== false,
      isSuperAdmin:
        hmacSession.role === "Super Admin" || ANCHOR_SUPER_ADMINS.has(hmacSession.email)
    };
  }

  // Optional fallback: if caller passed a live verified Firebase ID token
  if (firebaseApiKey && token.split(".").length === 3) {
    const fb = await verifyFirebaseIdToken(token, firebaseApiKey);
    if (fb.valid && fb.emailVerified && ANCHOR_SUPER_ADMINS.has(fb.email)) {
      return {
        authorized: true,
        email: fb.email,
        role: "Super Admin",
        canWrite: true,
        isSuperAdmin: true
      };
    }
  }

  return { authorized: false };
}

export function safeJsonParseBody(rawBody) {
  if (rawBody == null) return {};
  if (typeof rawBody === "object") return rawBody;
  if (typeof rawBody === "string") {
    try {
      return JSON.parse(rawBody || "{}");
    } catch {
      return null;
    }
  }
  return {};
}
