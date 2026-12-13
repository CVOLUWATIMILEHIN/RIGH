/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Mail,
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Video,
  Copy,
  Check,
  Search,
  Sparkles,
  RefreshCw,
  MessageCircle,
  Info
} from "lucide-react";
import { Registration, G3MeetConfig, normalizeGoogleMeetUrl } from "../lib/db";
import { getAdminAuthHeaders, getSafeErrorMessage } from "../lib/errorMask";

export type G3BroadcastTemplateId = "meet-reminder" | "live-now" | "schedule-update" | "custom";

interface AdminG3BroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  g3Registrations: Registration[];
  meetConfig: G3MeetConfig;
  initialTemplate?: G3BroadcastTemplateId;
  onBroadcastComplete: (sentCount: number, failedCount: number, subject: string) => void;
}

interface G3RecipientItem {
  key: string;
  registrationId: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
}

interface DeliveryResultItem {
  email: string;
  fullName: string;
  success: boolean;
  simulated?: boolean;
  error?: string | null;
}

const G3_WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/Edz8GULjFbXEbT9e1K3Gfk?s=cl&p=a&mlu=4&ilr=4&iam=2";

const G3_PORTAL_URL = "https://rmahub.ai.studio/g3";

function isDeliverableEmail(email?: string): boolean {
  const clean = (email || "").trim().toLowerCase();
  if (!clean) return false;
  if (clean.endsWith(".local") || clean.endsWith("@example.com")) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

function buildTemplateContent(
  templateId: G3BroadcastTemplateId,
  meetConfig: G3MeetConfig
): { subject: string; body: string } {
  const activeMeet = normalizeGoogleMeetUrl(meetConfig.meetUrl || "");
  const meetPlaceholder = activeMeet || "{{meetLink}}";
  const sessionTitle =
    meetConfig.sessionTitle?.trim() || "G3 Summit 2026/2027 — The Relevance Question";
  const scheduleLabel =
    meetConfig.scheduleLabel?.trim() || "Every Saturday in December 2026 & Jan 2, 2027 • 8:00 PM WAT";

  if (templateId === "live-now") {
    return {
      subject: `🔴 LIVE NOW: Join G3 Summit on Google Meet — ${sessionTitle}`,
      body: `Dear {{fullName}},

We are LIVE now for ${sessionTitle}!

Join the session directly via Google Meet using the link below:
* Google Meet Link: ${meetPlaceholder}
* Website Venue Page: ${G3_PORTAL_URL}
* Schedule: ${scheduleLabel}

Kindly keep your microphone muted as you join and stay engaged throughout the conversation and Q&A.

If you need quick assistance, hop into our official G3 WhatsApp Community:
* WhatsApp Group: {{whatsappLink}}

See you inside!
Right-Minds Africa Hub — G3 Summit Team`
    };
  }

  if (templateId === "schedule-update") {
    return {
      subject: `G3 Summit Update: Upcoming Session & Access Details`,
      body: `Dear {{fullName}},

Greetings from Right-Minds Africa Hub!

Here is an important update ahead of our upcoming G3 Summit session (${sessionTitle}):
* Time & Schedule: ${scheduleLabel}
* Virtual Venue: Google Meet via ${G3_PORTAL_URL}
* Direct Google Meet Link: ${meetPlaceholder}

Please mark your calendar, prepare your notes and questions, and invite a friend to register on ${G3_PORTAL_URL}.

Stay connected in the G3 WhatsApp Community:
* WhatsApp Link: {{whatsappLink}}

Warm regards,
Right-Minds Africa Hub — G3 Summit Team`
    };
  }

  if (templateId === "custom") {
    return {
      subject: `Important Message for G3 Summit 2026/2027 Participants`,
      body: `Dear {{fullName}},

Thank you for registering for the G3 Summit 2026/2027 (The Relevance Question) with Right-Minds Africa Hub.

[Write your custom update here]

Event Access Links:
* G3 Summit Website Page: ${G3_PORTAL_URL}
* Google Meet Room: ${meetPlaceholder}
* Official G3 WhatsApp Community: {{whatsappLink}}

Warm regards,
Right-Minds Africa Hub Team`
    };
  }

  // Default: "meet-reminder"
  return {
    subject: `Your Google Meet Access Link — G3 Summit 2026/2027 (${sessionTitle})`,
    body: `Dear {{fullName}},

Thank you for registering for the Right-Minds Africa Hub G3 Summit 2026/2027 — The Relevance Question!

Here are your official virtual venue details to attend on Google Meet:
* Session: ${sessionTitle}
* Schedule: ${scheduleLabel}
* Join via Website Page: ${G3_PORTAL_URL}
* Direct Google Meet Link: ${meetPlaceholder}

Room Etiquette & Tips:
1. Join 5 minutes early so you settle in comfortably before we start.
2. Keep your microphone muted upon entry and use the chat / raise-hand feature during Q&A.
3. Join our WhatsApp group for real-time reminders and replays: {{whatsappLink}}

We look forward to hosting you!

Warm regards,
Right-Minds Africa Hub — G3 Summit Team`
  };
}

export default function AdminG3BroadcastModal({
  isOpen,
  onClose,
  g3Registrations,
  meetConfig,
  initialTemplate = "meet-reminder",
  onBroadcastComplete
}: AdminG3BroadcastModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<G3BroadcastTemplateId>(initialTemplate);
  const [subject, setSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [recipientSearch, setRecipientSearch] = useState("");
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);

  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [results, setResults] = useState<DeliveryResultItem[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const [copiedWhatsappText, setCopiedWhatsappText] = useState(false);

  const { validRecipients, skippedRegistrants } = useMemo(() => {
    const seenEmails = new Set<string>();
    const valid: G3RecipientItem[] = [];
    const skipped: Registration[] = [];

    for (const reg of g3Registrations) {
      const cleanEmail = (reg.email || "").trim().toLowerCase();
      if (!isDeliverableEmail(cleanEmail)) {
        skipped.push(reg);
        continue;
      }
      if (seenEmails.has(cleanEmail)) continue;
      seenEmails.add(cleanEmail);

      valid.push({
        key: cleanEmail,
        registrationId: reg.registrationId || reg.referenceNumber || reg.id || "G3-2026",
        fullName: (reg.fullName || "Participant").trim(),
        email: cleanEmail,
        phone: reg.phone || "",
        role: reg.primaryRole || reg.department || "Participant"
      });
    }

    return { validRecipients: valid, skippedRegistrants: skipped };
  }, [g3Registrations]);

  // Initialize template & select all valid emails when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const tpl = initialTemplate || "meet-reminder";
    setSelectedTemplate(tpl);
    const { subject: initialSubj, body: initialBody } = buildTemplateContent(tpl, meetConfig);
    setSubject(initialSubj);
    setMessageBody(initialBody);
    setSelectedEmails(validRecipients.map((r) => r.email));
    setResults([]);
    setSendError(null);
    setProgress({ done: 0, total: 0 });
    setRecipientSearch("");
  }, [isOpen, initialTemplate, meetConfig, validRecipients]);

  const handleTemplateSelect = (tplId: G3BroadcastTemplateId) => {
    setSelectedTemplate(tplId);
    const { subject: s, body: b } = buildTemplateContent(tplId, meetConfig);
    setSubject(s);
    setMessageBody(b);
  };

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return validRecipients;
    return validRecipients.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [validRecipients, recipientSearch]);

  const selectedRecipientObjects = useMemo(
    () => validRecipients.filter((r) => selectedEmails.includes(r.email)),
    [validRecipients, selectedEmails]
  );

  const toggleRecipient = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const selectAllValid = () => {
    setSelectedEmails(validRecipients.map((r) => r.email));
  };

  const clearSelection = () => {
    setSelectedEmails([]);
  };

  const appendToken = (token: string) => {
    setMessageBody((prev) => (prev.endsWith("\n") || prev === "" ? `${prev}${token}` : `${prev} ${token}`));
  };

  const activeMeetUrl = normalizeGoogleMeetUrl(meetConfig.meetUrl || "");

  const previewBody = useMemo(() => {
    const sample = selectedRecipientObjects[0] || validRecipients[0] || {
      fullName: "Chinedu Okafor",
      email: "participant@example.com",
      registrationId: "G3-2026-SAMPLE"
    };
    return messageBody
      .replace(/\{\{fullName\}\}/g, sample.fullName)
      .replace(/\{\{name\}\}/g, sample.fullName.split(" ")[0] || sample.fullName)
      .replace(/\{\{email\}\}/g, sample.email)
      .replace(/\{\{registrationId\}\}/g, sample.registrationId)
      .replace(/\{\{referenceNumber\}\}/g, sample.registrationId)
      .replace(/\{\{meetLink\}\}/g, activeMeetUrl || "(Google Meet link not set yet)")
      .replace(/\{\{whatsappLink\}\}/g, G3_WHATSAPP_GROUP_URL);
  }, [messageBody, selectedRecipientObjects, validRecipients, activeMeetUrl]);

  const dispatchRecipients = async (targets: G3RecipientItem[]) => {
    setSendError(null);
    if (!subject.trim() || !messageBody.trim()) {
      setSendError("Please provide both an email subject and message body.");
      return;
    }
    if (targets.length === 0) {
      setSendError("Please select at least one recipient with a valid email address.");
      return;
    }

    setIsSending(true);
    setProgress({ done: 0, total: targets.length });
    const collectedResults: DeliveryResultItem[] = [];
    const batchSize = 3;

    try {
      for (let i = 0; i < targets.length; i += batchSize) {
        const chunk = targets.slice(i, i + batchSize);
        const resp = await fetch("/api/email/trigger", {
          method: "POST",
          headers: getAdminAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            event: "G3_BULK_MESSAGE",
            payload: {
              subject: subject.trim(),
              message: messageBody.trim(),
              meetUrl: activeMeetUrl,
              whatsappLink: G3_WHATSAPP_GROUP_URL,
              recipients: chunk.map((r) => ({
                email: r.email,
                fullName: r.fullName,
                registrationId: r.registrationId
              }))
            }
          })
        });

        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data) {
          const errMsg = getSafeErrorMessage(data?.error, "Unable to send this batch. Please try again.");
          for (const item of chunk) {
            collectedResults.push({
              email: item.email,
              fullName: item.fullName,
              success: false,
              error: errMsg
            });
          }
        } else if (Array.isArray(data.results)) {
          collectedResults.push(...data.results);
        }

        setResults([...collectedResults]);
        setProgress({ done: Math.min(i + chunk.length, targets.length), total: targets.length });
      }

      const sent = collectedResults.filter((r) => r.success).length;
      const failed = collectedResults.filter((r) => !r.success).length;
      onBroadcastComplete(sent, failed, subject.trim());
    } catch (err: any) {
      setSendError(getSafeErrorMessage(err, "Unexpected network error during G3 bulk broadcast."));
    } finally {
      setIsSending(false);
    }
  };

  const handleRetryFailed = () => {
    const failedEmails = new Set(results.filter((r) => !r.success).map((r) => r.email));
    const retryTargets = validRecipients.filter((r) => failedEmails.has(r.email));
    if (retryTargets.length > 0) {
      dispatchRecipients(retryTargets);
    }
  };

  const handleCopyWhatsappBroadcast = () => {
    const whatsappMessage = `*RIGHT-MINDS AFRICA HUB — G3 SUMMIT 2026/2027*\n\n*${subject.trim() || "Session Update"}*\n\n${messageBody
      .replace(/\{\{fullName\}\}/g, "G3 Participant")
      .replace(/\{\{name\}\}/g, "Friend")
      .replace(/\{\{meetLink\}\}/g, activeMeetUrl || G3_PORTAL_URL)
      .replace(/\{\{whatsappLink\}\}/g, G3_WHATSAPP_GROUP_URL)}`;

    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(whatsappMessage);
      setCopiedWhatsappText(true);
      setTimeout(() => setCopiedWhatsappText(false), 2500);
    }
  };

  if (!isOpen) return null;

  const sentCount = results.filter((r) => r.success && !r.simulated).length;
  const simulatedCount = results.filter((r) => r.success && r.simulated).length;
  const failedCount = results.filter((r) => !r.success).length;
  const firstFailureReason = results.find((r) => !r.success && r.error)?.error || "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-left">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0F2942] via-[#133857] to-[#103D2E] text-white px-5 sm:px-7 py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/35 text-amber-300 text-[10px] font-black uppercase tracking-widest">
              <Send size={11} />
              <span>G3 Summit Cohort Broadcast</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black font-display tracking-tight">
              Message All Registered G3 Summit Participants
            </h3>
            <p className="text-xs text-slate-300">
              Send personalized emails in one click to everyone registered for G3 Summit ({validRecipients.length} valid email{validRecipients.length === 1 ? "" : "s"} ready).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-slate-50/70">
          {/* Active Meet Room Banner */}
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              activeMeetUrl
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Video
                size={18}
                className={activeMeetUrl ? "text-emerald-600 shrink-0 mt-0.5" : "text-amber-600 shrink-0 mt-0.5"}
              />
              <div className="text-xs">
                <p className="font-bold">
                  {activeMeetUrl
                    ? `Active Website Google Meet Room: ${activeMeetUrl}`
                    : "No Google Meet link has been saved yet."}
                </p>
                <p className="text-[11px] opacity-80">
                  {activeMeetUrl
                    ? "The token {{meetLink}} will automatically insert this live Meet URL for every recipient."
                    : "Tip: Paste your Google Meet link in the G3 Summit panel first, or include it directly in your message."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyWhatsappBroadcast}
              className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-[11px] font-bold text-slate-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              {copiedWhatsappText ? (
                <>
                  <Check size={13} className="text-emerald-600" />
                  <span>Copied WhatsApp Text!</span>
                </>
              ) : (
                <>
                  <MessageCircle size={13} className="text-emerald-600" />
                  <span>Copy WhatsApp Cohort Text</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: Composer */}
            <div className="lg:col-span-7 space-y-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <span className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Quick Broadcast Templates
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: "meet-reminder", label: "Meet Link" },
                      { id: "live-now", label: "Live Now" },
                      { id: "schedule-update", label: "Schedule" },
                      { id: "custom", label: "Custom" }
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateSelect(tpl.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedTemplate === tpl.id
                          ? "bg-[#0F2942] text-white border-[#0F2942] shadow-xs"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5">
                  Email Subject *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter broadcast subject line..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#0F2942] focus:bg-white"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Personalized Message Body *
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => appendToken("{{fullName}}")}
                      className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-mono font-bold text-slate-700 cursor-pointer"
                    >
                      + {"{{fullName}}"}
                    </button>
                    <button
                      type="button"
                      onClick={() => appendToken("{{meetLink}}")}
                      className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-[10px] font-mono font-bold text-emerald-800 cursor-pointer"
                    >
                      + {"{{meetLink}}"}
                    </button>
                    <button
                      type="button"
                      onClick={() => appendToken("{{whatsappLink}}")}
                      className="px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-[10px] font-mono font-bold text-amber-800 cursor-pointer"
                    >
                      + {"{{whatsappLink}}"}
                    </button>
                  </div>
                </div>
                <textarea
                  rows={10}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Type your message to all registered G3 Summit participants..."
                  className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed text-slate-800 font-medium focus:outline-none focus:border-[#0F2942] focus:bg-white resize-y"
                />
              </div>

              {/* Sample Live Preview */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles size={11} className="text-orange-500" /> Live Preview (First Selected Recipient)
                  </span>
                  <span className="font-mono text-slate-400">
                    {selectedRecipientObjects[0]?.email || "preview"}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-700 leading-relaxed max-h-36 overflow-y-auto">
                  {previewBody}
                </pre>
              </div>
            </div>

            {/* Right 5 cols: Recipient Selector */}
            <div className="lg:col-span-5 flex flex-col bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-[#0F2942]" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Recipients ({selectedEmails.length}/{validRecipients.length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={selectAllValid}
                    className="text-emerald-700 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-slate-500 hover:underline cursor-pointer"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={recipientSearch}
                  onChange={(e) => setRecipientSearch(e.target.value)}
                  placeholder="Filter participants by name or email..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#0F2942]"
                />
              </div>

              {skippedRegistrants.length > 0 && (
                <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start gap-2">
                  <Info size={14} className="shrink-0 mt-0.5 text-slate-500" />
                  <span>
                    {skippedRegistrants.length} imported registrant{skippedRegistrants.length === 1 ? "" : "s"} without a real email address (phone/WhatsApp only) were excluded from email dispatch. Use <strong>Copy WhatsApp Cohort Text</strong> to reach everyone on WhatsApp too.
                  </span>
                </div>
              )}

              <div className="flex-1 min-h-[240px] max-h-[340px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {filteredRecipients.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No matching G3 Summit registrants with deliverable emails found.
                  </div>
                ) : (
                  filteredRecipients.map((recipient) => {
                    const checked = selectedEmails.includes(recipient.email);
                    const resultItem = results.find((r) => r.email === recipient.email);
                    return (
                      <label
                        key={recipient.key}
                        className={`flex items-start justify-between gap-2.5 p-2.5 cursor-pointer transition-colors ${
                          checked ? "bg-emerald-50/40" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={isSending}
                            onChange={() => toggleRecipient(recipient.email)}
                            className="mt-1 rounded border-slate-300 text-[#103D2E] focus:ring-[#103D2E]"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {recipient.fullName}
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono truncate">
                              {recipient.email}
                            </p>
                          </div>
                        </div>
                        {resultItem && (
                          <span
                            title={
                              resultItem.error ||
                              (resultItem.simulated
                                ? "Preview mode only — configure Gmail App Password in Email Settings to send to live inbox"
                                : `Delivered directly to ${resultItem.email}`)
                            }
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                              resultItem.success
                                ? resultItem.simulated
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {resultItem.success ? (resultItem.simulated ? "Preview" : "Sent") : "Failed"}
                          </span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Error & Delivery Progress Banner */}
          {sendError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 font-semibold flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{sendError}</span>
            </div>
          )}

          {(isSending || results.length > 0) && (
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  {isSending ? (
                    <>
                      <Loader2 size={15} className="animate-spin text-orange-500" />
                      <span>
                        Sending G3 Broadcast ({progress.done} of {progress.total} processed)...
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2
                        size={16}
                        className={failedCount > 0 ? "text-rose-600" : simulatedCount > 0 ? "text-amber-600" : "text-emerald-600"}
                      />
                      <span>
                        Broadcast Finished: {sentCount} sent directly
                        {simulatedCount > 0 ? `, ${simulatedCount} preview only` : ""}
                        {failedCount > 0 ? `, ${failedCount} failed` : ""}.
                      </span>
                    </>
                  )}
                </div>

                {!isSending && failedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleRetryFailed}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw size={12} />
                    <span>Retry {failedCount} Failed</span>
                  </button>
                )}
              </div>

              {progress.total > 0 && (
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                  />
                </div>
              )}

              {failedCount > 0 && (
                <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 space-y-1">
                  <p className="font-bold">
                    {firstFailureReason || "External participant delivery could not be completed."}
                  </p>
                  <p>
                    Member emails are addressed directly to each participant&apos;s inbox and are never redirected to the super admin email. Go to <strong>System Settings &rarr; Email Settings</strong> and save your Gmail Address + 16-char Gmail App Password (or verified custom sender domain) to deliver live emails.
                  </p>
                </div>
              )}

              {simulatedCount > 0 && failedCount === 0 && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Preview mode only: No live outgoing mail gateway is active yet. Go to <strong>System Settings &rarr; Email Settings</strong> and save your Gmail Address + 16-character Gmail App Password to send real emails directly to participants&apos; inboxes.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            All dispatched messages are logged in <strong>Settings &rarr; Email Logs</strong>.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => dispatchRecipients(selectedRecipientObjects)}
              disabled={isSending || selectedRecipientObjects.length === 0}
              className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md inline-flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Sending ({progress.done}/{progress.total})...</span>
                </>
              ) : (
                <>
                  <Mail size={14} />
                  <span>Send to {selectedRecipientObjects.length} Participant{selectedRecipientObjects.length === 1 ? "" : "s"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
