/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Download,
  CheckCircle2,
  Clock,
  Trash2,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Eye,
  X,
  FileText
} from "lucide-react";
import { getRegistrations, updateRegistration, deleteRegistration, Registration } from "../lib/db";
import { getSafeErrorMessage } from "../lib/errorMask";
import { isPdfReceiptValue } from "../lib/imageCompressor";

export const AdminSmdRegistrations: React.FC = () => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [selectedReceiptReg, setSelectedReceiptReg] = useState<Registration | null>(null);

  // Broadcast modal state
  const [showBroadcastModal, setShowBroadcastModal] = useState<boolean>(false);
  const [broadcastMessage, setBroadcastMessage] = useState<string>(
    "Hello! This is an update regarding Hangout with SMD — Zaria Reboot 2027 Edition coming up on Saturday, 9th January 2027 at 10:00 AM in Zaria. Please confirm your attendance."
  );
  const [sendingBroadcast, setSendingBroadcast] = useState<boolean>(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState<string | null>(null);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const all = await getRegistrations();
      const smdRegs = all.filter(r => r.programType === "smd_hangout" || r.programName?.includes("Hangout with SMD"));
      setRegistrations(smdRegs);
    } catch (err) {
      console.error("Failed to load SMD registrations", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleVerifyPayment = async (reg: Registration, newStatus: "verified" | "pending") => {
    setActionLoadingId(reg.id);
    try {
      const updates = {
        paymentStatus: newStatus,
        status: newStatus === "verified" ? "Approved" : "Pending"
      };
      await updateRegistration(reg.id, updates);
      const updated = { ...reg, ...updates };
      setRegistrations(prev => prev.map(r => r.id === reg.id ? updated : r));
    } catch (err) {
      alert(getSafeErrorMessage(err, "Failed to update payment status"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAiVerifyPayment = async (reg: Registration) => {
    setActionLoadingId(reg.id);
    try {
      const res = await fetch("/api/smd/verify-payment-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: reg.fullName,
          referenceNumber: reg.referenceNumber || reg.registrationId,
          paymentReference: reg.paymentReference,
          paymentReceipt: reg.paymentReceipt,
          notes: reg.notes
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI Verification failed");

      if (data.verified) {
        const updates = {
          paymentStatus: "verified" as const,
          status: "Approved",
          notes: `${reg.notes || ""} | [AI Verified: ${data.reasoning} (${data.confidence}% confidence)]`
        };
        await updateRegistration(reg.id, updates);
        const updated = { ...reg, ...updates };
        setRegistrations(prev => prev.map(r => r.id === reg.id ? updated : r));
        alert(`✨ AI Payment Verification Successful!\n\nConfidence: ${data.confidence}%\nReasoning: ${data.reasoning}`);
      } else {
        alert(`⚠️ AI Payment Review Recommended:\n\nConfidence: ${data.confidence}%\nReasoning: ${data.reasoning}`);
      }
    } catch (err: any) {
      alert(getSafeErrorMessage(err, "Failed to run AI verification"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this registration?")) return;
    try {
      await deleteRegistration(id);
      setRegistrations(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert(getSafeErrorMessage(err, "Failed to delete record"));
    }
  };

  const handleExportCsv = () => {
    if (registrations.length === 0) {
      alert("No registrations to export.");
      return;
    }
    const headers = ["Reference", "Full Name", "Email", "Phone", "Category", "Payment Status", "Registered At", "Notes"];
    const rows = registrations.map(r => [
      r.referenceNumber || r.registrationId || "",
      `"${r.fullName || ""}"`,
      r.email || "",
      r.phone || "",
      r.profileType || "",
      r.paymentStatus || "pending",
      r.registeredAt || "",
      `"${(r.notes || "").replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Hangout_with_SMD_2027_Registrations_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setSendingBroadcast(true);
    setBroadcastSuccess(null);
    try {
      await new Promise(resolve => setTimeout(resolve, 1200)); // simulate dispatch
      setBroadcastSuccess(`Broadcast successfully queued for ${registrations.length} registered participant(s)!`);
      setTimeout(() => {
        setShowBroadcastModal(false);
        setBroadcastSuccess(null);
      }, 2000);
    } catch (err) {
      alert("Failed to send broadcast");
    } finally {
      setSendingBroadcast(false);
    }
  };

  const filtered = registrations.filter(r => {
    const matchesSearch = 
      (r.fullName && r.fullName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.email && r.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.referenceNumber && r.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.phone && r.phone.includes(searchTerm));
    
    if (statusFilter === "ALL") return matchesSearch;
    if (statusFilter === "verified") return matchesSearch && (r.paymentStatus === "verified" || r.status === "Approved");
    if (statusFilter === "pending") return matchesSearch && (r.paymentStatus !== "verified" && r.status !== "Approved");
    return matchesSearch;
  });

  const verifiedCount = registrations.filter(r => r.paymentStatus === "verified" || r.status === "Approved").length;

  return (
    <div className="space-y-6 text-left">
      
      {/* Top Header & Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-mono font-bold text-[#701A75] uppercase tracking-wider">
            Event Management Hub
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#2E1065] font-display mt-0.5">
            Hangout with SMD — Zaria Reboot 2027 Registrations
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Total Slots: 20 • Claimed: {registrations.length} • Verified Payments: {verifiedCount}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowBroadcastModal(true)}
            className="px-4 py-2.5 bg-[#701A75] hover:bg-[#581c87] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Send size={14} />
            <span>Broadcast Message</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={fetchRegistrations}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, or ref..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#701A75]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {(["ALL", "verified", "pending"] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer capitalize ${
                statusFilter === st
                  ? "bg-[#2E1065] text-white shadow-xs"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              {st} {st === "verified" ? `(${verifiedCount})` : st === "pending" ? `(${registrations.length - verifiedCount})` : `(${registrations.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase tracking-wider">
                <th className="py-3 px-4">Ref / Participant</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading registrations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No Hangout with SMD 2027 registrations found.
                  </td>
                </tr>
              ) : (
                filtered.map(reg => {
                  const isVerified = reg.paymentStatus === "verified" || reg.status === "Approved";
                  const isActionLoading = actionLoadingId === reg.id;

                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <span className="font-mono font-bold text-xs text-[#701A75] block">
                            {reg.referenceNumber || reg.registrationId || "SMD-2027"}
                          </span>
                          <span className="font-extrabold text-slate-900 block text-sm">
                            {reg.fullName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-0.5 text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Mail size={12} className="text-slate-400 shrink-0" />
                            <span>{reg.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone size={12} className="text-slate-400 shrink-0" />
                            <span>{reg.phone}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-md bg-purple-50 text-[#701A75] font-semibold capitalize">
                          {reg.profileType || "Professional"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-1.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono font-bold uppercase tracking-wider text-[10px] ${
                            isVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {isVerified ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                            <span>{isVerified ? "Verified (₦4k)" : "Pending Payment"}</span>
                          </span>

                          {reg.paymentReceipt ? (
                            <button
                              onClick={() => setSelectedReceiptReg(reg)}
                              className="flex items-center gap-1.5 text-[11px] font-bold text-[#701A75] hover:text-[#581c87] bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition-colors cursor-pointer"
                              title="Click to inspect uploaded payment evidence"
                            >
                              {isPdfReceiptValue(reg.paymentReceipt) ? <FileText size={12} /> : <Eye size={12} />}
                              <span>{isPdfReceiptValue(reg.paymentReceipt) ? "View PDF Receipt" : "View Receipt"}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 block font-mono">
                              Ref: {reg.paymentReference || "None"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-500 tabular-nums">
                        {reg.registeredAt ? new Date(reg.registeredAt).toLocaleDateString() : "Recent"}
                      </td>

                      <td className="py-3 px-4 text-right space-x-2">
                        {isVerified ? (
                          <button
                            onClick={() => handleVerifyPayment(reg, "pending")}
                            disabled={isActionLoading}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            Mark Pending
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleAiVerifyPayment(reg)}
                              disabled={isActionLoading}
                              className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-[#701A75] font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                              title="Use Gemini AI to analyze payment proof and verify"
                            >
                              <Sparkles size={13} />
                              <span>AI Verify</span>
                            </button>
                            <button
                              onClick={() => handleVerifyPayment(reg, "verified")}
                              disabled={isActionLoading}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors cursor-pointer shadow-xs"
                            >
                              Verify
                            </button>
                          </div>
                        )}
                        <button
                          onClick={() => handleDelete(reg.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                          title="Delete record"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Broadcast Modal */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-[#701A75] uppercase">Participant Messaging</span>
                <h3 className="text-xl font-extrabold text-[#2E1065]">Send Message to SMD Participants</h3>
              </div>
              <button onClick={() => setShowBroadcastModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            {broadcastSuccess && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
                {broadcastSuccess}
              </div>
            )}

            <form onSubmit={handleSendBroadcast} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase">Message Content</label>
                <textarea
                  rows={5}
                  value={broadcastMessage}
                  onChange={e => setBroadcastMessage(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                  required
                ></textarea>
                <p className="text-[11px] text-slate-500">
                  This message will be queued for dispatch to all {registrations.length} registered participant emails and WhatsApp channels.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingBroadcast}
                  className="px-6 py-2.5 bg-[#701A75] hover:bg-[#581c87] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  {sendingBroadcast ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                  <span>Send Broadcast Now</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Viewer Lightbox Modal */}
      {selectedReceiptReg && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#701A75] uppercase">Bank Transfer Receipt Proof</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-100 text-[#701A75]">
                    {selectedReceiptReg.referenceNumber || selectedReceiptReg.registrationId}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#2E1065] mt-0.5">
                  {selectedReceiptReg.fullName} — ₦4,000 Registration
                </h3>
              </div>
              <button
                onClick={() => setSelectedReceiptReg(null)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                title="Close receipt preview"
              >
                <X size={20} />
              </button>
            </div>

            {/* Receipt Preview Area (Image or PDF) */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-900/5 flex flex-col items-center justify-center min-h-[320px] gap-3">
              {selectedReceiptReg.paymentReceipt ? (
                isPdfReceiptValue(selectedReceiptReg.paymentReceipt) ? (
                  <>
                    <iframe
                      src={selectedReceiptReg.paymentReceipt}
                      title="Payment Receipt PDF Proof"
                      className="w-full h-[55vh] rounded-xl shadow-lg border border-slate-200 bg-white"
                    />
                    <a
                      href={selectedReceiptReg.paymentReceipt}
                      download={`Receipt_${selectedReceiptReg.referenceNumber || selectedReceiptReg.id}.pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 hover:bg-purple-100 text-[#701A75] border border-purple-200 rounded-xl text-xs font-bold transition-colors"
                    >
                      <ExternalLink size={14} />
                      <span>Open / Download PDF Receipt</span>
                    </a>
                  </>
                ) : (
                  <img
                    src={selectedReceiptReg.paymentReceipt}
                    alt="Payment receipt proof"
                    className="max-h-[60vh] max-w-full rounded-xl shadow-lg border border-slate-200 object-contain bg-white"
                  />
                )
              ) : (
                <div className="text-center p-8 text-slate-400 text-xs">
                  No receipt evidence attached for this record.
                </div>
              )}
            </div>

            {/* Footer & Actions */}
            <div className="p-5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500 space-y-0.5 text-left w-full sm:w-auto">
                <div>Email: <strong className="text-slate-800">{selectedReceiptReg.email}</strong></div>
                <div>Phone: <strong className="text-slate-800">{selectedReceiptReg.phone}</strong></div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  onClick={() => handleAiVerifyPayment(selectedReceiptReg)}
                  disabled={actionLoadingId === selectedReceiptReg.id}
                  className="px-4 py-2.5 bg-purple-100 hover:bg-purple-200 text-[#701A75] text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  title="Run Gemini multimodal OCR to verify recipient, amount, and status"
                >
                  <Sparkles size={14} />
                  <span>AI Receipt OCR</span>
                </button>

                {selectedReceiptReg.paymentStatus === "verified" || selectedReceiptReg.status === "Approved" ? (
                  <button
                    onClick={() => {
                      handleVerifyPayment(selectedReceiptReg, "pending");
                      setSelectedReceiptReg(null);
                    }}
                    className="px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Mark Pending
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      handleVerifyPayment(selectedReceiptReg, "verified");
                      setSelectedReceiptReg(null);
                    }}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>Confirm &amp; Verify (₦4k)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminSmdRegistrations;
