/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  getG3Sessions,
  saveG3Session,
  deleteG3Session,
  G3SessionRecord,
  G3SessionPillar,
  G3SessionPricingTip,
  G3SessionQandA
} from "../lib/db";
import {
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  Eye,
  EyeOff,
  Calendar,
  User,
  AlertCircle,
  Save,
  Video,
  Loader2,
  ExternalLink
} from "lucide-react";

interface AdminG3SessionsProps {
  hasWriteAccess: boolean;
  onLogAction: (msg: string) => void;
}

export default function AdminG3Sessions({
  hasWriteAccess,
  onLogAction
}: AdminG3SessionsProps) {
  const [sessions, setSessions] = useState<G3SessionRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [editingSession, setEditingSession] = useState<G3SessionRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const data = await getG3Sessions();
      setSessions(data);
    } catch (err) {
      console.error("Error loading G3 sessions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
    const handleUpdate = () => loadSessions();
    window.addEventListener("rma_g3_sessions_updated", handleUpdate);
    return () => window.removeEventListener("rma_g3_sessions_updated", handleUpdate);
  }, []);

  const showToast = (text: string, type: "success" | "error") => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleOpenNewModal = () => {
    if (!hasWriteAccess) {
      showToast("Access Denied: Read-only administrator.", "error");
      return;
    }
    const nextNum = sessions.length + 1;
    setEditingSession({
      id: `session-${nextNum}-${Date.now().toString().slice(-4)}`,
      weekNumber: `Week 0${nextNum}`,
      sessionTitle: "",
      speakerName: "",
      speakerRole: "",
      moderatorName: "",
      dateLabel: "Saturday, December 2026 • 8:00 PM WAT",
      videoUrl: "",
      videoTitle: "",
      overview: "",
      pillars: [
        { index: "01", name: "", summary: "", actionPoint: "" }
      ],
      pricingTips: [],
      qAndA: [],
      takeaways: [""],
      isVisible: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (session: G3SessionRecord) => {
    if (!hasWriteAccess) {
      showToast("Access Denied: Read-only administrator.", "error");
      return;
    }
    const copy: G3SessionRecord = JSON.parse(JSON.stringify(session));
    copy.moderatorName = copy.moderatorName || "";
    copy.videoUrl = copy.videoUrl || "";
    copy.videoTitle = copy.videoTitle || "";
    copy.pillars = Array.isArray(copy.pillars) ? copy.pillars : [];
    copy.pricingTips = Array.isArray(copy.pricingTips) ? copy.pricingTips : [];
    copy.qAndA = Array.isArray(copy.qAndA) ? copy.qAndA : [];
    copy.takeaways = Array.isArray(copy.takeaways) ? copy.takeaways : [];
    setEditingSession(copy);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!hasWriteAccess) {
      showToast("Access Denied: Read-only administrator.", "error");
      return;
    }
    try {
      const updated = await deleteG3Session(id);
      setSessions(updated);
      setConfirmDeleteId(null);
      onLogAction(`[G3 SESSIONS] Deleted session: "${title}"`);
      showToast("Deleted session successfully.", "success");
    } catch {
      showToast("Failed to delete session.", "error");
    }
  };

  const handleToggleVisibility = async (session: G3SessionRecord) => {
    if (!hasWriteAccess) {
      showToast("Access Denied: Read-only administrator.", "error");
      return;
    }
    try {
      const updatedRecord = { ...session, isVisible: !session.isVisible };
      const updatedList = await saveG3Session(updatedRecord);
      setSessions(updatedList);
      onLogAction(`[G3 SESSIONS] Toggled visibility for "${session.sessionTitle}" to ${updatedRecord.isVisible}`);
      showToast(`Updated visibility for ${session.weekNumber}.`, "success");
    } catch {
      showToast("Failed updating session visibility.", "error");
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession || !hasWriteAccess) return;

    if (!editingSession.sessionTitle.trim() || !editingSession.speakerName.trim()) {
      showToast("Please enter a session title and speaker name.", "error");
      return;
    }

    const cleaned: G3SessionRecord = {
      ...editingSession,
      weekNumber: editingSession.weekNumber.trim() || "Session",
      sessionTitle: editingSession.sessionTitle.trim(),
      speakerName: editingSession.speakerName.trim(),
      speakerRole: editingSession.speakerRole.trim(),
      moderatorName: (editingSession.moderatorName || "").trim(),
      dateLabel: editingSession.dateLabel.trim(),
      videoUrl: (editingSession.videoUrl || "").trim(),
      videoTitle: (editingSession.videoTitle || "").trim(),
      overview: editingSession.overview.trim(),
      pillars: (editingSession.pillars || [])
        .filter((p) => p.name.trim() || p.summary.trim())
        .map((p, idx) => ({
          index: p.index.trim() || `0${idx + 1}`,
          name: p.name.trim(),
          summary: p.summary.trim(),
          actionPoint: p.actionPoint.trim()
        })),
      pricingTips: (editingSession.pricingTips || [])
        .filter((t) => t.title.trim() || t.description.trim())
        .map((t) => ({
          title: t.title.trim(),
          description: t.description.trim()
        })),
      qAndA: (editingSession.qAndA || [])
        .filter((q) => q.question.trim() || q.answer.trim())
        .map((q) => ({
          question: q.question.trim(),
          answer: q.answer.trim()
        })),
      takeaways: (editingSession.takeaways || []).map((t) => t.trim()).filter(Boolean)
    };

    setIsSaving(true);
    try {
      const updated = await saveG3Session(cleaned);
      setSessions(updated);
      setIsModalOpen(false);
      onLogAction(`[G3 SESSIONS] Saved session: "${cleaned.sessionTitle}" (${cleaned.weekNumber})`);
      showToast("G3 session summary and video updated on website.", "success");
    } catch {
      showToast("Failed saving session.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Array field helpers
  const updatePillar = (idx: number, field: keyof G3SessionPillar, val: string) => {
    if (!editingSession) return;
    const next = [...editingSession.pillars];
    next[idx] = { ...next[idx], [field]: val };
    setEditingSession({ ...editingSession, pillars: next });
  };

  const addPillar = () => {
    if (!editingSession) return;
    const nextIdx = editingSession.pillars.length + 1;
    setEditingSession({
      ...editingSession,
      pillars: [
        ...editingSession.pillars,
        { index: `0${nextIdx}`, name: "", summary: "", actionPoint: "" }
      ]
    });
  };

  const removePillar = (idx: number) => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      pillars: editingSession.pillars.filter((_, i) => i !== idx)
    });
  };

  const updateTip = (idx: number, field: keyof G3SessionPricingTip, val: string) => {
    if (!editingSession) return;
    const next = [...editingSession.pricingTips];
    next[idx] = { ...next[idx], [field]: val };
    setEditingSession({ ...editingSession, pricingTips: next });
  };

  const addTip = () => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      pricingTips: [...editingSession.pricingTips, { title: "", description: "" }]
    });
  };

  const removeTip = (idx: number) => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      pricingTips: editingSession.pricingTips.filter((_, i) => i !== idx)
    });
  };

  const updateQA = (idx: number, field: keyof G3SessionQandA, val: string) => {
    if (!editingSession) return;
    const next = [...editingSession.qAndA];
    next[idx] = { ...next[idx], [field]: val };
    setEditingSession({ ...editingSession, qAndA: next });
  };

  const addQA = () => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      qAndA: [...editingSession.qAndA, { question: "", answer: "" }]
    });
  };

  const removeQA = (idx: number) => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      qAndA: editingSession.qAndA.filter((_, i) => i !== idx)
    });
  };

  const updateTakeaway = (idx: number, val: string) => {
    if (!editingSession) return;
    const next = [...editingSession.takeaways];
    next[idx] = val;
    setEditingSession({ ...editingSession, takeaways: next });
  };

  const addTakeaway = () => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      takeaways: [...editingSession.takeaways, ""]
    });
  };

  const removeTakeaway = (idx: number) => {
    if (!editingSession) return;
    setEditingSession({
      ...editingSession,
      takeaways: editingSession.takeaways.filter((_, i) => i !== idx)
    });
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header Banner */}
      <div className="bg-[#0F2942] text-white p-6 sm:p-8 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-300 font-semibold">
            <span>G3 Summit 2026/2027</span>
            <span aria-hidden="true">·</span>
            <span>Session Summaries &amp; Videos</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold font-display">
            Manage Summit Sessions, Summaries &amp; Videos
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Add new weekly sessions, attach YouTube, Google Drive, or MP4 replay videos per session, and edit summaries, pillars, Q&amp;A highlights, and takeaways live.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNewModal}
          disabled={!hasWriteAccess}
          className="px-5 py-3 bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={16} />
          <span>Add New Session</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.type === "success" ? <Check size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Sessions Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-500 text-xs font-mono">
          Loading G3 sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
          No G3 sessions configured yet. Click &ldquo;Add New Session&rdquo; to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`bg-white rounded-2xl p-6 border space-y-4 flex flex-col justify-between ${
                session.isVisible ? "border-slate-200" : "border-slate-300 opacity-75 bg-slate-50"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-brand-orange">
                    <span>{session.weekNumber}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={session.videoUrl ? "text-emerald-700" : "text-slate-400"}>
                      {session.videoUrl ? "Video Linked" : "No Video Link"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(session)}
                    title={session.isVisible ? "Visible on website" : "Hidden on website"}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      session.isVisible
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    {session.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                    <span>{session.isVisible ? "Published" : "Hidden"}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-brand-blue font-display line-clamp-2">
                    {session.sessionTitle}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                    <User size={13} className="text-brand-orange shrink-0" />
                    <span className="truncate">{session.speakerName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar size={12} className="shrink-0" />
                    <span className="truncate">{session.dateLabel}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {session.overview}
                </p>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-slate-500 tabular-nums">
                  <span>{session.pillars?.length || 0} Pillars</span>
                  <span aria-hidden="true">·</span>
                  <span>{session.pricingTips?.length || 0} Insights</span>
                  <span aria-hidden="true">·</span>
                  <span>{session.qAndA?.length || 0} Q&amp;A</span>
                  <span aria-hidden="true">·</span>
                  <span>{session.takeaways?.length || 0} Takeaways</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                {session.videoUrl ? (
                  <a
                    href={session.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-brand-blue hover:text-brand-orange inline-flex items-center gap-1"
                  >
                    <Video size={13} />
                    <span>Open Video</span>
                    <ExternalLink size={11} />
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Add video in Edit Session
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(session)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-brand-blue text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Edit size={13} />
                    <span>Edit Summary &amp; Video</span>
                  </button>

                  {confirmDeleteId === session.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(session.id, session.sessionTitle)}
                        className="px-2.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-2 bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(session.id)}
                      className="p-2 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                      title="Delete session"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Session Editor Modal */}
      {isModalOpen && editingSession && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 shadow-2xl max-h-[92vh] overflow-y-auto text-left">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-brand-orange">
                  G3 Summit Editor
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-brand-blue font-display">
                  {sessions.some((s) => s.id === editingSession.id)
                    ? `Edit ${editingSession.weekNumber} Summary & Video`
                    : "Create New G3 Session Summary"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSession} className="space-y-6">
              {/* Basic Session Metadata */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Session Details &amp; Speakers
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Week / Session Label *</label>
                    <input
                      type="text"
                      value={editingSession.weekNumber}
                      onChange={(e) => setEditingSession({ ...editingSession, weekNumber: e.target.value })}
                      placeholder="e.g. Week 03"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Date &amp; Time Label *</label>
                    <input
                      type="text"
                      value={editingSession.dateLabel}
                      onChange={(e) => setEditingSession({ ...editingSession, dateLabel: e.target.value })}
                      placeholder="e.g. Saturday, December 19, 2026 • 8:00 PM WAT"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Session Title *</label>
                  <input
                    type="text"
                    value={editingSession.sessionTitle}
                    onChange={(e) => setEditingSession({ ...editingSession, sessionTitle: e.target.value })}
                    placeholder="e.g. Adaptability, Innovation & Navigating a Changing World"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Speaker Name *</label>
                    <input
                      type="text"
                      value={editingSession.speakerName}
                      onChange={(e) => setEditingSession({ ...editingSession, speakerName: e.target.value })}
                      placeholder="e.g. Miss Precious Okanume"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Speaker Title / Role</label>
                    <input
                      type="text"
                      value={editingSession.speakerRole}
                      onChange={(e) => setEditingSession({ ...editingSession, speakerRole: e.target.value })}
                      placeholder="e.g. Founder, Pregitals Global Ltd"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Moderator / Host</label>
                    <input
                      type="text"
                      value={editingSession.moderatorName || ""}
                      onChange={(e) => setEditingSession({ ...editingSession, moderatorName: e.target.value })}
                      placeholder="e.g. Abana Ogechi"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                </div>
              </div>

              {/* Video Link Section */}
              <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                      2. Session Video Recording
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Paste a YouTube, Google Drive replay, Vimeo, or direct MP4 link to display an embedded video player in this session.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Video URL</label>
                    <input
                      type="url"
                      value={editingSession.videoUrl || ""}
                      onChange={(e) => setEditingSession({ ...editingSession, videoUrl: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/.../view"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Video Title (optional)</label>
                    <input
                      type="text"
                      value={editingSession.videoTitle || ""}
                      onChange={(e) => setEditingSession({ ...editingSession, videoTitle: e.target.value })}
                      placeholder="e.g. G3 Summit 3.0 — Session 2 Full Replay"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                </div>
              </div>

              {/* Session Overview */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  3. Executive Summary / Overview *
                </label>
                <textarea
                  rows={4}
                  value={editingSession.overview}
                  onChange={(e) => setEditingSession({ ...editingSession, overview: e.target.value })}
                  placeholder="Write the opening overview and main theme covered in this session..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-brand-blue"
                  required
                />
              </div>

              {/* Key Pillars Editor */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    4. Key Pillars / Principles ({editingSession.pillars.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addPillar}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-brand-blue text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Pillar</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {editingSession.pillars.map((pillar, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={pillar.index}
                          onChange={(e) => updatePillar(idx, "index", e.target.value)}
                          placeholder="01"
                          className="w-14 px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-center"
                        />
                        <input
                          type="text"
                          value={pillar.name}
                          onChange={(e) => updatePillar(idx, "name", e.target.value)}
                          placeholder="Pillar title (e.g. Skills & Competence)"
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => removePillar(idx)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          title="Remove pillar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={pillar.summary}
                        onChange={(e) => updatePillar(idx, "summary", e.target.value)}
                        placeholder="Core explanation / takeaway..."
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        value={pillar.actionPoint}
                        onChange={(e) => updatePillar(idx, "actionPoint", e.target.value)}
                        placeholder="Actionable application step..."
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Practical Insights / Pricing Tips Editor */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    5. Key Frameworks / Strategies ({editingSession.pricingTips.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addTip}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-brand-blue text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Framework</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editingSession.pricingTips.map((tip, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={tip.title}
                          onChange={(e) => updateTip(idx, "title", e.target.value)}
                          placeholder="Framework or tip title..."
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => removeTip(idx)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={tip.description}
                        onChange={(e) => updateTip(idx, "description", e.target.value)}
                        placeholder="Detailed guidance..."
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Q&A Editor */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    6. Q&amp;A Highlights ({editingSession.qAndA.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addQA}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-brand-blue text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Q&amp;A</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editingSession.qAndA.map((qa, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={qa.question}
                          onChange={(e) => updateQA(idx, "question", e.target.value)}
                          placeholder="Question asked during session..."
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => removeQA(idx)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={qa.answer}
                        onChange={(e) => updateQA(idx, "answer", e.target.value)}
                        placeholder="Speaker response / insight..."
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Takeaways Checklist Editor */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    7. Action Takeaways Checklist ({editingSession.takeaways.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addTakeaway}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-brand-blue text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Action Step</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editingSession.takeaways.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 w-6 text-right tabular-nums">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => updateTakeaway(idx, e.target.value)}
                        placeholder="Actionable takeaway or reflection prompt..."
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeTakeaway(idx)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Publish Checkbox & Submit */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                <input
                  type="checkbox"
                  id="isVisibleCheck"
                  checked={editingSession.isVisible}
                  onChange={(e) => setEditingSession({ ...editingSession, isVisible: e.target.checked })}
                  className="w-4 h-4 text-brand-blue rounded border-slate-300"
                />
                <label htmlFor="isVisibleCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Publish &amp; display on public G3 Program page immediately
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  <span>{isSaving ? "Saving..." : "Save Session & Video"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
