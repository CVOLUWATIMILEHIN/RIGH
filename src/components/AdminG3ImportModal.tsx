/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  X,
  FileSpreadsheet,
  Upload,
  Link2,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  Sparkles,
  Download,
  RefreshCw
} from "lucide-react";
import { Registration, saveRegistration } from "../lib/db";
import { getAdminAuthHeaders, getSafeErrorMessage } from "../lib/errorMask";

interface AdminG3ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingRegistrations: Registration[];
  onImportComplete: (importedCount: number, skippedCount: number, sourceLabel: string) => Promise<void>;
}

interface ParsedG3Row {
  rowNumber: number;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  role: string;
  aspiration: string;
  submittedAt?: string;
  extraSummary: string;
  isDuplicate: boolean;
}

const G3_WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/Edz8GULjFbXEbT9e1K3Gfk?s=cl&p=a&mlu=4&ilr=4&iam=2";

function parseDelimitedTable(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "").trim();
  if (!text) return [];

  // Detect tab-separated paste from Google Sheets / Excel vs comma-separated CSV
  const firstLine = text.split(/\r?\n/)[0] || "";
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = tabCount > commaCount ? "\t" : ",";

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField);
        currentField = "";
      } else if (char === "\r" || char === "\n") {
        currentRow.push(currentField);
        currentField = "";
        if (currentRow.some((cell) => cell.trim() !== "")) {
          rows.push(currentRow);
        }
        currentRow = [];
        if (char === "\r" && nextChar === "\n") i++;
      } else {
        currentField += char;
      }
    }
  }

  if (currentField !== "" || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== "")) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function parseTimestampToIso(raw?: string): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  const parsed = new Date(raw.trim());
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 2020 && parsed.getFullYear() <= 2035) {
    return parsed.toISOString();
  }
  return undefined;
}

export default function AdminG3ImportModal({
  isOpen,
  onClose,
  existingRegistrations,
  onImportComplete
}: AdminG3ImportModalProps) {
  const [sourceTab, setSourceTab] = useState<"sheet" | "csv" | "paste">("sheet");
  const [sheetUrl, setSheetUrl] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const [parseError, setParseError] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedG3Row[]>([]);
  const [sendConfirmationEmails, setSendConfirmationEmails] = useState(false);

  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
  const [importSummary, setImportSummary] = useState<{
    imported: number;
    skipped: number;
    failed: number;
    lastError?: string;
  } | null>(null);

  const existingG3Emails = useMemo(() => {
    const set = new Set<string>();
    for (const reg of existingRegistrations) {
      const isG3 =
        reg.programType?.toLowerCase() === "g3" ||
        reg.profileType?.toLowerCase() === "g3" ||
        (reg.programName || "").toLowerCase().includes("g3");
      if (isG3 && reg.email) {
        set.add(reg.email.trim().toLowerCase());
      }
    }
    return set;
  }, [existingRegistrations]);

  if (!isOpen) return null;

  const parseRawTableToG3 = (rawText: string, label: string) => {
    setParseError("");
    setImportSummary(null);

    const rows = parseDelimitedTable(rawText);
    if (rows.length < 2) {
      setParsedRows([]);
      setParseError("No data rows found. Make sure the sheet/CSV includes a header row plus at least one registrant row.");
      return;
    }

    const rawHeaders = rows[0].map((h) => h.trim());
    const headers = rawHeaders.map((h) => h.toLowerCase());

    const findCol = (keywords: string[]) =>
      headers.findIndex((h) => keywords.some((k) => h.includes(k)));
    const findAllCols = (keywords: string[]) =>
      headers
        .map((h, idx) => (keywords.some((k) => h.includes(k)) ? idx : -1))
        .filter((idx) => idx !== -1);

    const idxFullName = findCol(["full name", "your name", "participant", "candidate", "applicant"]);
    const idxGenericName =
      idxFullName === -1
        ? headers.findIndex((h) => h.includes("name") && !h.includes("school") && !h.includes("organisation") && !h.includes("organization") && !h.includes("business"))
        : idxFullName;
    const idxFirstName = idxGenericName === -1 ? findCol(["first name", "firstname"]) : -1;
    const idxLastName = idxGenericName === -1 ? findCol(["last name", "surname", "lastname"]) : -1;
    const emailCols = findAllCols(["email", "e-mail", "mail"]);
    const idxPhone = findCol(["whatsapp", "phone", "mobile", "tel", "contact number", "number"]);
    const idxState = findCol(["state of residence", "state"]);
    const idxCity = findCol(["city/town", "city", "town"]);
    const idxLocation = idxState === -1 && idxCity === -1 ? findCol(["location", "country", "residence", "where are you"]) : -1;
    const idxRole = findCol(["describes you", "role", "category", "occupation", "profession", "status", "student", "describe yourself"]);
    const idxGoal = findCol(["hope to learn", "expectation", "goal", "inspired", "aspiration", "learn or gain"]);
    const idxTimestamp = findCol(["timestamp", "submitted", "date", "time"]);

    if (idxGenericName === -1 && idxFirstName === -1 && emailCols.length === 0) {
      setParsedRows([]);
      setParseError(
        `Could not detect Name or Email columns. Found headers: ${rawHeaders.slice(0, 8).join(", ")}. Make sure your sheet has Name and Email columns.`
      );
      return;
    }

    const seenInFile = new Set<string>();
    const mapped: ParsedG3Row[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const combinedName =
        idxGenericName !== -1
          ? (row[idxGenericName] || "").trim()
          : `${idxFirstName !== -1 ? (row[idxFirstName] || "").trim() : ""} ${idxLastName !== -1 ? (row[idxLastName] || "").trim() : ""}`.trim();

      // Check all Email columns (Google Forms often has both auto-collected Email Address and manual Email Address)
      let email = "";
      for (const cIdx of emailCols) {
        const candidate = (row[cIdx] || "").trim().toLowerCase();
        if (candidate && candidate.includes("@") && candidate.includes(".")) {
          email = candidate;
          break;
        }
      }

      const phone = idxPhone !== -1 ? (row[idxPhone] || "").trim() : "";
      const stateVal = idxState !== -1 ? (row[idxState] || "").trim() : "";
      const cityVal = idxCity !== -1 ? (row[idxCity] || "").trim() : "";
      const location =
        idxLocation !== -1
          ? (row[idxLocation] || "").trim()
          : [cityVal, stateVal].filter(Boolean).join(", ");
      const role = idxRole !== -1 ? (row[idxRole] || "").trim() : "";
      const aspiration = idxGoal !== -1 ? (row[idxGoal] || "").trim() : "";
      const submittedAt = idxTimestamp !== -1 ? parseTimestampToIso(row[idxTimestamp]) : undefined;

      // Skip blank lines
      if (!combinedName && !email && !phone) continue;

      const fullName = combinedName || (email ? email.split("@")[0] : `G3 Registrant #${i}`);
      const safeEmail = email && email.includes("@") ? email : `no-email-row-${i}@g3-import.local`;

      // Collect any extra Google Form columns so no form answers are lost
      const usedIndices = new Set(
        [idxGenericName, idxFirstName, idxLastName, ...emailCols, idxPhone, idxState, idxCity, idxLocation, idxRole, idxGoal, idxTimestamp].filter(
          (idx) => idx !== -1
        )
      );
      const extras: string[] = [];
      rawHeaders.forEach((headerName, colIdx) => {
        if (!usedIndices.has(colIdx) && row[colIdx] && row[colIdx].trim()) {
          extras.push(`${headerName}: ${row[colIdx].trim()}`);
        }
      });

      const dedupeKey = email && email.includes("@") ? email : `${fullName.toLowerCase()}|${phone}`;
      const isDuplicate = existingG3Emails.has(safeEmail) || seenInFile.has(dedupeKey);
      seenInFile.add(dedupeKey);

      mapped.push({
        rowNumber: i + 1,
        fullName,
        email: safeEmail,
        phone: phone || "Provided via G3 Sheet",
        location: location || "Not specified (Virtual)",
        role: role || "G3 Summit Participant",
        aspiration,
        submittedAt,
        extraSummary: extras.join(" | "),
        isDuplicate
      });
    }

    if (mapped.length === 0) {
      setParsedRows([]);
      setParseError("No valid registrant rows were found after parsing.");
      return;
    }

    setSourceLabel(label);
    setParsedRows(mapped);
  };

  const handleFetchGoogleSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetUrl.trim()) {
      setParseError("Please paste your G3 Google Sheet link first.");
      return;
    }

    setIsFetchingSheet(true);
    setParseError("");
    setParsedRows([]);
    setImportSummary(null);

    try {
      const res = await fetch("/api/google-sheet-csv", {
        method: "POST",
        headers: getAdminAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ sheetUrl: sheetUrl.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.csv) {
        throw new Error(getSafeErrorMessage(data?.error, "Unable to import the Google Sheet. Please check sharing permissions or upload the CSV file."));
      }

      parseRawTableToG3(data.csv, "Google Sheet Link");
    } catch (err: any) {
      setParseError(getSafeErrorMessage(err, "Unable to load the Google Sheet right now. Please try again."));
    } finally {
      setIsFetchingSheet(false);
    }
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      parseRawTableToG3(text, file.name);
    } catch {
      setParseError("Could not read the selected CSV file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleParsePasted = () => {
    if (!pastedText.trim()) {
      setParseError("Paste rows from Google Sheets or Excel (including the header row) first.");
      return;
    }
    parseRawTableToG3(pastedText, "Pasted Spreadsheet Rows");
  };

  const newRowsCount = parsedRows.filter((r) => !r.isDuplicate).length;
  const duplicateRowsCount = parsedRows.filter((r) => r.isDuplicate).length;

  const handleConfirmImport = async () => {
    const toImport = parsedRows.filter((r) => !r.isDuplicate);
    if (toImport.length === 0) {
      setParseError("All rows in this sheet are already in the backend G3 registry.");
      return;
    }

    setIsImporting(true);
    setParseError("");
    setImportProgress({ current: 0, total: toImport.length });

    let imported = 0;
    let failed = 0;
    let lastError = "";

    for (let i = 0; i < toImport.length; i++) {
      const row = toImport[i];
      setImportProgress({ current: i + 1, total: toImport.length });

      const notesParts = [
        `[G3 Summit 2026/2027 — Imported from ${sourceLabel}]`,
        row.role ? `Role/Category: ${row.role}` : "",
        row.aspiration ? `Expectations/Goal: ${row.aspiration}` : "",
        row.extraSummary ? row.extraSummary : ""
      ].filter(Boolean);

      try {
        await saveRegistration(
          {
            fullName: row.fullName,
            applicantName: row.fullName,
            email: row.email,
            phone: row.phone,
            location: row.location,
            profileType: "g3",
            programType: "g3",
            programName: "G3 Summit 2026/2027 — The Relevance Question",
            primaryRole: row.role,
            department: row.role,
            aspiration: row.aspiration || undefined,
            contactMethod: "WhatsApp",
            whatsappLink: G3_WHATSAPP_GROUP_URL,
            status: "Received",
            notes: notesParts.join("\n")
          },
          {
            skipEmailTrigger: !sendConfirmationEmails,
            skipNotification: true,
            registeredAtOverride: row.submittedAt
          }
        );
        imported++;
      } catch (err: any) {
        failed++;
        lastError = getSafeErrorMessage(err, "Row import failed.");
      }
    }

    setImportSummary({
      imported,
      skipped: duplicateRowsCount,
      failed,
      lastError: lastError || undefined
    });
    setIsImporting(false);

    if (imported > 0) {
      await onImportComplete(imported, duplicateRowsCount, sourceLabel);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      "Timestamp,Full Name,Email Address,Phone / WhatsApp Number,Location / State,Role / Category,Expectations",
      "2026-11-26 10:15:00,Adaeze Okafor,adaeze@example.com,+2348012345678,Lagos,Student / Undergraduate,Clarity and career direction for 2027"
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "G3_Summit_Import_Template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden text-left my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-[#0F2942] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-orange-500/20 border border-orange-400/30 rounded-xl text-orange-300">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h3 className="font-display font-black text-base sm:text-lg uppercase tracking-tight">
                Import G3 Summit Registrants to Backend
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Pull directly from your G3 Google Form Sheet link, upload a CSV export, or paste rows to sync into Cloud Firestore.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Source Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSourceTab("sheet");
                setParseError("");
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                sourceTab === "sheet"
                  ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Link2 size={16} className={sourceTab === "sheet" ? "text-emerald-700" : "text-slate-400"} />
              <div>
                <div className="text-xs font-extrabold uppercase">Google Sheet Link</div>
                <div className="text-[11px] opacity-75">Paste live sheet URL</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceTab("csv");
                setParseError("");
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                sourceTab === "csv"
                  ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Upload size={16} className={sourceTab === "csv" ? "text-emerald-700" : "text-slate-400"} />
              <div>
                <div className="text-xs font-extrabold uppercase">Upload CSV File</div>
                <div className="text-[11px] opacity-75">From Google Forms / Excel</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceTab("paste");
                setParseError("");
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                sourceTab === "paste"
                  ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ClipboardPaste size={16} className={sourceTab === "paste" ? "text-emerald-700" : "text-slate-400"} />
              <div>
                <div className="text-xs font-extrabold uppercase">Paste Rows</div>
                <div className="text-[11px] opacity-75">Copy-paste from Sheet</div>
              </div>
            </button>
          </div>

          {/* Tab 1: Google Sheet Link */}
          {sourceTab === "sheet" && (
            <form onSubmit={handleFetchGoogleSheet} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                  G3 Responses Google Sheet URL
                </label>
                <p className="text-xs text-slate-500">
                  In Google Sheets, set sharing to <strong>Anyone with the link → Viewer</strong>, copy the link, and paste it below. Re-syncing later automatically skips duplicates.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  required
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:border-[#103D2E]"
                />
                <button
                  type="submit"
                  disabled={isFetchingSheet}
                  className="px-5 py-2.5 bg-[#103D2E] hover:bg-[#0b2b20] text-amber-300 font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {isFetchingSheet ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Fetching Sheet...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw size={14} />
                      <span>Load from Sheet</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Tab 2: Upload CSV */}
          {sourceTab === "csv" && (
            <div className="p-5 bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#103D2E] flex items-center justify-center mx-auto">
                <Upload size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-slate-800 uppercase">
                  Upload Google Forms / Google Sheets CSV Export
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  In Google Sheets, click <strong>File → Download → Comma Separated Values (.csv)</strong> and select that file here.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <label className="px-5 py-2.5 bg-[#103D2E] hover:bg-[#0b2b20] text-amber-300 font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer">
                  <Upload size={14} />
                  <span>Choose CSV File</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={13} />
                  <span>Sample CSV Template</span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 3: Paste Rows */}
          {sourceTab === "paste" && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                  Paste Copied Rows (Include Header Row)
                </label>
                <p className="text-xs text-slate-500">
                  Select all rows in your G3 Google Sheet (Ctrl+A → Ctrl+C) and paste below.
                </p>
              </div>
              <textarea
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Timestamp	Full Name	Email Address	Phone Number	Location	Role..."
                className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:border-[#103D2E]"
              />
              <button
                type="button"
                onClick={handleParsePasted}
                className="px-5 py-2.5 bg-[#103D2E] hover:bg-[#0b2b20] text-amber-300 font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Preview Pasted Rows</span>
              </button>
            </div>
          )}

          {/* Error Banner */}
          {parseError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5 font-medium">
              <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Import Result Summary */}
          {importSummary && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                importSummary.failed === 0
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <div className="font-extrabold flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>
                  Imported {importSummary.imported} G3 registrant{importSummary.imported === 1 ? "" : "s"} into Cloud Firestore
                  {importSummary.skipped > 0 ? ` (${importSummary.skipped} duplicates skipped)` : ""}
                  {importSummary.failed > 0 ? ` • ${importSummary.failed} failed` : ""}.
                </span>
              </div>
              {importSummary.lastError && (
                <p className="text-[11px] text-rose-700 font-mono">Last error: {importSummary.lastError}</p>
              )}
            </div>
          )}

          {/* Parsed Rows Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                    <Users size={13} />
                    Total Found: {parsedRows.length}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    Ready to Import: {newRowsCount}
                  </span>
                  {duplicateRowsCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">
                      Duplicates Skipped: {duplicateRowsCount}
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendConfirmationEmails}
                    onChange={(e) => setSendConfirmationEmails(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Also send confirmation emails on import</span>
                </label>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 sticky top-0">
                      <tr>
                        <th className="px-3.5 py-2.5">Status</th>
                        <th className="px-3.5 py-2.5">Full Name</th>
                        <th className="px-3.5 py-2.5">Email</th>
                        <th className="px-3.5 py-2.5">Phone / WhatsApp</th>
                        <th className="px-3.5 py-2.5">Location</th>
                        <th className="px-3.5 py-2.5">Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 100).map((row) => (
                        <tr key={row.rowNumber} className={row.isDuplicate ? "bg-slate-50/70 opacity-60" : "bg-white"}>
                          <td className="px-3.5 py-2 whitespace-nowrap">
                            {row.isDuplicate ? (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                Duplicate
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                New G3
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2 font-bold text-slate-800">{row.fullName}</td>
                          <td className="px-3.5 py-2 font-mono text-[11px] text-slate-600">{row.email}</td>
                          <td className="px-3.5 py-2 font-mono text-[11px] text-slate-600">{row.phone}</td>
                          <td className="px-3.5 py-2 text-slate-600">{row.location}</td>
                          <td className="px-3.5 py-2 text-slate-600 truncate max-w-[160px]">{row.role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 100 && (
                  <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 font-medium">
                    Showing first 100 of {parsedRows.length} rows — all {newRowsCount} new rows will be imported.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {isImporting ? (
              <span className="font-mono font-bold text-[#103D2E] inline-flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" />
                Saving {importProgress.current} of {importProgress.total} to Firestore registrations...
              </span>
            ) : (
              <span>Records are saved to Firestore collection <code className="font-mono font-bold text-slate-700">registrations</code> with ID prefix <code className="font-mono font-bold text-slate-700">G3-2026-</code>.</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isImporting}
              className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={isImporting || newRowsCount === 0}
              className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {isImporting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  <span>Import {newRowsCount} G3 Record{newRowsCount === 1 ? "" : "s"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
