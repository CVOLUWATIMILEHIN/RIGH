/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Safe Google Sheets CSV export proxy for Admin G3 / Registration Roster imports.
// Only permits official docs.google.com/spreadsheets URLs to prevent SSRF.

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

  // Handle "Publish to web" links: /spreadsheets/d/e/2PACX-.../pubhtml or /pub?output=csv
  if (parsed.pathname.includes("/spreadsheets/d/e/")) {
    const pubUrl = new URL(parsed.toString());
    pubUrl.pathname = pubUrl.pathname.replace(/\/pubhtml\/?$/i, "/pub");
    if (!pubUrl.pathname.endsWith("/pub")) {
      pubUrl.pathname = pubUrl.pathname.replace(/\/+$/, "") + "/pub";
    }
    pubUrl.searchParams.set("output", "csv");
    return [pubUrl.toString()];
  }

  // Standard Google Sheet URL: /spreadsheets/d/<SHEET_ID>/edit#gid=<GID>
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
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const sheetUrl = String(body.sheetUrl || "").trim();

    if (!sheetUrl) {
      return res.status(400).json({ error: "Missing sheetUrl in request body." });
    }

    const candidateUrls = buildGoogleSheetCsvUrls(sheetUrl);
    let lastError = "Could not fetch CSV from Google Sheets.";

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
            csv: text,
            sourceUrl: targetUrl
          });
        }

        if (looksLikeHtmlLogin || response.status === 401 || response.status === 403) {
          lastError =
            "This Google Sheet is private. In Google Sheets, click Share → General access → 'Anyone with the link' (Viewer), OR go to File → Download → Comma Separated Values (.csv) and upload the file in the Upload CSV tab.";
        } else {
          lastError = `Google Sheets returned HTTP ${response.status}.`;
        }
      } catch (fetchErr) {
        lastError = fetchErr?.message || "Network error contacting Google Sheets.";
      }
    }

    return res.status(400).json({ ok: false, error: lastError });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err?.message || "Invalid Google Sheets link."
    });
  }
}
