/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Safe Google Sheets CSV export proxy for Admin G3 / Registration Roster imports.
// Only permits official docs.google.com/spreadsheets URLs to prevent SSRF and requires Admin auth.
import {
  applyApiSecurityHeaders,
  requireAdminRequest,
  safeJsonParseBody,
  sendMaskedError
} from "./_security.js";

const FIREBASE_API_KEY = process.env.VITE_FIREBASE_API_KEY || "AIzaSyBpRxsFugEu8RwO1PV7AkOPq_xfz8qgc9U";

function buildGoogleSheetCsvUrls(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Please enter a valid Google Sheets URL.");
  }

  if (parsed.protocol !== "https:" || parsed.hostname !== "docs.google.com") {
    throw new Error("Only official https://docs.google.com/spreadsheets/... links are supported.");
  }

  if (!parsed.pathname.startsWith("/spreadsheets/")) {
    throw new Error("That link does not appear to be a Google Sheets URL.");
  }

  if (parsed.pathname.includes("/spreadsheets/d/e/")) {
    const pubUrl = new URL(parsed.toString());
    pubUrl.pathname = pubUrl.pathname.replace(/\/pubhtml\/?$/i, "/pub");
    if (!pubUrl.pathname.endsWith("/pub")) {
      pubUrl.pathname = pubUrl.pathname.replace(/\/+$/, "") + "/pub";
    }
    pubUrl.searchParams.set("output", "csv");
    return [pubUrl.toString()];
  }

  const idMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})/);
  if (!idMatch || !idMatch[1]) {
    throw new Error("Could not find a Google Sheet ID in that URL.");
  }

  const sheetId = idMatch[1];
  let gid = parsed.searchParams.get("gid") || "";
  if (!gid && parsed.hash) {
    const hashMatch = parsed.hash.match(/gid=(\d+)/);
    if (hashMatch && hashMatch[1]) gid = hashMatch[1];
  }

  const gidQuery = gid ? `&gid=${encodeURIComponent(gid)}` : "";
  return [
    `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidQuery}`,
    `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv${gidQuery}`
  ];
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

    const admin = await requireAdminRequest(req, body, FIREBASE_API_KEY);
    if (!admin.authorized) {
      return sendMaskedError(res, 401, "Administrator sign-in is required.");
    }

    const sheetUrl = String(body.sheetUrl || "").trim();
    if (!sheetUrl) {
      return sendMaskedError(res, 400, "Please provide a Google Sheets URL.");
    }

    let candidateUrls;
    try {
      candidateUrls = buildGoogleSheetCsvUrls(sheetUrl);
    } catch (valErr) {
      return sendMaskedError(res, 400, valErr?.message || "Invalid Google Sheets link.");
    }

    let lastSafeError = "Could not fetch CSV from Google Sheets. Please verify the link is shared as 'Anyone with the link' or upload the CSV file directly.";

    for (const targetUrl of candidateUrls) {
      try {
        const response = await fetch(targetUrl, {
          method: "GET",
          redirect: "follow",
          headers: {
            "User-Agent": "RightMindsAfricaHub/1.0",
            Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8"
          }
        });

        const text = await response.text();
        const trimmed = text.trim();
        const looksLikeHtmlLogin =
          trimmed.startsWith("<!DOCTYPE html") ||
          trimmed.startsWith("<html") ||
          trimmed.includes("accounts.google.com/ServiceLogin") ||
          trimmed.includes("Sign in - Google Accounts");

        if (response.ok && trimmed.length > 0 && !looksLikeHtmlLogin) {
          return res.status(200).json({
            ok: true,
            csv: text
          });
        }

        if (looksLikeHtmlLogin || response.status === 401 || response.status === 403) {
          lastSafeError =
            "This Google Sheet is private. In Google Sheets, click Share → General access → 'Anyone with the link' (Viewer), or download as CSV and upload it directly.";
        }
      } catch (fetchErr) {
        console.error("[GoogleSheetCsv] Fetch failure:", fetchErr?.message || fetchErr);
      }
    }

    return sendMaskedError(res, 400, lastSafeError);
  } catch (err) {
    return sendMaskedError(res, 500, "Unable to import the Google Sheet right now.", "GoogleSheetCsv", err);
  }
}
