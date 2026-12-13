/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PageContainer } from "./PageContainer";
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  Sparkles,
  Users,
  CreditCard,
  Phone,
  HelpCircle,
  Loader2,
  Ticket,
  ChevronRight,
  Building,
  X,
  Upload,
  Camera,
  Trash2,
  FileText
} from "lucide-react";
import { saveRegistration, getRegistrations, Registration } from "../lib/db";
import { getSafeErrorMessage } from "../lib/errorMask";
import { processPaymentEvidenceFile, isPdfReceiptValue } from "../lib/imageCompressor";

interface SmdHangoutPageProps {
  onBack: () => void;
  onOpenJoin: (profile?: string) => void;
}

const TOTAL_SLOTS = 20;
const SMD_FLYER_IMAGE = "/assets/aistudio/Right-Minds_Africa_Hub_Hangout_Poster_ccaab525.png";
const SMD_BANK_DETAILS = {
  bankName: "Moniepoint",
  accountName: "Right-Mind Africa Hub Limited",
  accountNumber: "6464551026",
  amount: 4000,
  supportPhone: "+234 701 094 3003"
};

export const SmdHangoutPage: React.FC<SmdHangoutPageProps> = ({ onBack, onOpenJoin }) => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [profileType, setProfileType] = useState("young_professional");
  const [expectations, setExpectations] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentReceipt, setPaymentReceipt] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string>("");
  const [receiptFileSize, setReceiptFileSize] = useState<string>("");
  const [isPdfReceipt, setIsPdfReceipt] = useState<boolean>(false);
  const [compressingImage, setCompressingImage] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingImage(true);
    setFormError(null);
    try {
      const processed = await processPaymentEvidenceFile(file);
      setPaymentReceipt(processed.receiptUrl);
      setReceiptFileName(file.name);
      setReceiptFileSize(processed.fileSizeLabel);
      setIsPdfReceipt(processed.isPdf);
    } catch (err: any) {
      setFormError(err.message || "Failed to process payment evidence. Ensure it is an image or PDF under 5MB.");
    } finally {
      setCompressingImage(false);
    }
  };

  const handleRemoveReceipt = () => {
    setPaymentReceipt(null);
    setReceiptFileName("");
    setReceiptFileSize("");
    setIsPdfReceipt(false);
  };
  const [successTicket, setSuccessTicket] = useState<{
    referenceNumber: string;
    fullName: string;
    email: string;
  } | null>(null);

  // Ticket Lookup state
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResult, setLookupResult] = useState<Registration | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const [copiedAccount, setCopiedAccount] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  const scrollToForm = () => {
    const el = document.getElementById("register-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    const eventDate = new Date("2027-01-09T10:00:00+01:00").getTime();
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const difference = eventDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchSmdRegs = async () => {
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
    fetchSmdRegs();
  }, []);

  const filledSlots = registrations.length;
  const remainingSlots = Math.max(0, TOTAL_SLOTS - filledSlots);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(SMD_BANK_DETAILS.accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2500);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError("Please enter your Full Name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!phone.trim()) {
      setFormError("Please enter your phone number.");
      return;
    }
    if (!paymentReceipt) {
      setFormError("Evidence of payment is required. Please upload an image or PDF receipt (max 5MB) to submit.");
      return;
    }
    if (filledSlots >= TOTAL_SLOTS) {
      setFormError("We are terribly sorry! All 20 slots for Hangout with SMD 2027 have been fully filled.");
      return;
    }

    setSubmitting(true);
    try {
      const refNo = `SMD-2027-${Math.floor(1000 + Math.random() * 9000)}`;
      const regData: Registration = {
        id: `smd_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        referenceNumber: refNo,
        registrationId: refNo,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        profileType: profileType,
        location: "Zaria, Nigeria",
        programType: "smd_hangout",
        programName: "Hangout with SMD — Zaria Reboot 2027 Edition",
        primaryGoal: expectations.trim() || "Reflect, Reset & Refocus",
        contactMethod: "WhatsApp",
        notes: `WhatsApp: ${whatsapp.trim() || phone.trim()} | Receipt: ${receiptFileName ? 'Uploaded (' + receiptFileName + ')' : 'None'} | Expectations: ${expectations.trim()}`,
        paymentMethod: "Bank Transfer (₦4,000)",
        paymentReference: paymentReference.trim() || `PENDING-${refNo}`,
        paymentReceipt: paymentReceipt || undefined,
        paymentStatus: "pending",
        status: "Received",
        registeredAt: new Date().toISOString()
      };

      await saveRegistration(regData);
      setSuccessTicket({
        referenceNumber: refNo,
        fullName: fullName.trim(),
        email: email.trim()
      });
      setRegistrations(prev => [regData, ...prev]);
    } catch (err: any) {
      setFormError(getSafeErrorMessage(err, "Failed to complete registration. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    if (!lookupQuery.trim()) {
      setLookupError("Please enter your email or reference number.");
      return;
    }

    setSearching(true);
    try {
      const all = await getRegistrations();
      const q = lookupQuery.trim().toLowerCase();
      const found = all.find(r => 
        (r.programType === "smd_hangout" || r.programName?.includes("Hangout with SMD")) &&
        (r.email.toLowerCase() === q || r.referenceNumber?.toLowerCase() === q || r.registrationId?.toLowerCase() === q)
      );

      if (found) {
        setLookupResult(found);
      } else {
        setLookupError("No registration found matching this email or reference number for Hangout with SMD 2027.");
      }
    } catch (err) {
      setLookupError("Error searching records. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="bg-white min-h-screen text-slate-900 font-sans pt-24 pb-20">
      
      {/* HERO SECTION */}
      <section className="bg-gradient-to-b from-[#2E1065]/10 via-[#701A75]/5 to-white border-b border-slate-200/80 py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#701A75_1px,transparent_1px)] [background-size:24px_24px] opacity-5 pointer-events-none" />
        
        <PageContainer>
          <div className="mb-8">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#701A75] hover:text-[#581c87] transition-colors cursor-pointer bg-purple-50 px-3.5 py-2 rounded-lg border border-purple-200"
            >
              ← Back to Overview
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-md bg-[#2E1065] text-white text-[11px] font-bold uppercase tracking-widest font-mono">
                  RIGHT-MINDS AFRICA &amp; SOUNDMIND DOCTOR
                </span>
                <span className="px-3 py-1 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold uppercase tracking-widest font-mono border border-amber-300">
                  ZARIA REBOOT 2027 EDITION
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#2E1065] font-display tracking-tight leading-[1.1]">
                Hangout with SMD <br />
                <span className="text-[#701A75]">Zaria Reboot 2027</span>
              </h1>

              <p className="text-lg sm:text-xl font-medium text-amber-700 tracking-wide font-display italic">
                Theme: Reflect • Reset • Refocus
              </p>

              <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
                An exclusive, high-impact restorative gathering hosted by <strong className="text-slate-900">Gracious-Esther (SoundMind-DOCTOR)</strong>, Founder of Right-Minds Africa Hub. Step away from distractions to calibrate your mind, realign your vision, and connect with sharp minds in Zaria.
              </p>

              {/* IMMEDIATE REGISTRATION CTA STRIP (ABOVE THE FOLD) */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(true)}
                  className="px-8 py-4 bg-[#701A75] hover:bg-[#581c87] text-white font-extrabold text-base rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2.5 group"
                >
                  <Sparkles size={18} className="text-amber-300 animate-pulse" />
                  <span>REGISTER NOW — ₦4,000</span>
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="px-6 py-4 bg-white hover:bg-purple-50 text-[#2E1065] border-2 border-[#2E1065]/20 font-bold text-sm rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Scroll to Page Form</span>
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Event Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Date</span>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#2E1065]">
                    <Calendar size={16} className="text-[#701A75] shrink-0" />
                    <span>Sat, 9th Jan 2027</span>
                  </div>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Time &amp; Fee</span>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#2E1065]">
                    <Clock size={16} className="text-[#701A75] shrink-0" />
                    <span>10:00 AM • ₦4,000</span>
                  </div>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Location</span>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#2E1065]">
                    <MapPin size={16} className="text-[#701A75] shrink-0" />
                    <span>Zaria, Nigeria</span>
                  </div>
                </div>
              </div>

              {/* Event Countdown Timer */}
              <div className="p-4 bg-[#2E1065] text-white rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300 uppercase tracking-widest font-mono">
                  <span>⏳ Countdown to Zaria Reboot 2027</span>
                  <span>Jan 9, 2027 • 10:00 AM</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center pt-1">
                  <div className="bg-white/10 rounded-xl p-2.5">
                    <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums block text-amber-300">{timeLeft.days}</span>
                    <span className="text-[10px] text-purple-200 uppercase font-bold">Days</span>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5">
                    <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums block text-amber-300">{timeLeft.hours}</span>
                    <span className="text-[10px] text-purple-200 uppercase font-bold">Hours</span>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5">
                    <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums block text-amber-300">{timeLeft.minutes}</span>
                    <span className="text-[10px] text-purple-200 uppercase font-bold">Mins</span>
                  </div>
                  <div className="bg-white/10 rounded-xl p-2.5">
                    <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums block text-amber-300">{timeLeft.seconds}</span>
                    <span className="text-[10px] text-purple-200 uppercase font-bold">Secs</span>
                  </div>
                </div>
              </div>

              {/* Live Slot Urgency Progress Bar */}
              <div className="p-5 bg-purple-50 border border-purple-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#2E1065]">
                  <span>Live Slot Availability (20 Seats Total)</span>
                  <span className="font-mono text-[#701A75] font-extrabold">{remainingSlots} Seats Left</span>
                </div>
                <div className="w-full bg-purple-200/70 h-3 rounded-full overflow-hidden">
                  <div 
                    className="bg-[#701A75] h-full transition-all duration-500 rounded-full"
                    style={{ width: `${Math.min(100, Math.round((filledSlots / TOTAL_SLOTS) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>{filledSlots} Registered ({Math.round((filledSlots / TOTAL_SLOTS) * 100)}% Claimed)</span>
                  <span className="font-semibold text-amber-800">⚡ High demand</span>
                </div>
                {/* Direct Register Action inside Urgency Card */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setIsRegisterModalOpen(true)}
                    className="w-full py-3 bg-[#2E1065] hover:bg-[#1f0b44] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <span>Instant Registration (Open Popup Form)</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Visual / Host Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900 group">
                <img
                  src={SMD_FLYER_IMAGE}
                  alt="Hangout with SMD Zaria Reboot 2027 Official Flyer"
                  className="w-full aspect-[4/3] object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2E1065]/90 via-[#2E1065]/30 to-transparent flex flex-col justify-end p-6 sm:p-8 text-left">
                  <span className="text-xs font-mono font-bold text-amber-300 uppercase tracking-widest">
                    Host &amp; Convener
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white font-display mt-1">
                    Gracious-Esther (SoundMind-DOCTOR)
                  </h3>
                  <p className="text-xs text-purple-200 mt-0.5">
                    Founder, Right-Minds Africa Hub • Performance &amp; Mindset Coach
                  </p>
                  <div className="mt-4 pt-4 border-t border-white/20 flex items-center justify-between text-xs text-white">
                    <span>Contact Inquiry: {SMD_BANK_DETAILS.supportPhone}</span>
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(true)}
                      className="font-mono bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <span>Register (₦4,000)</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </PageContainer>
      </section>

      {/* EVENT OVERVIEW & WHAT TO EXPECT */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <PageContainer>
          <div className="max-w-3xl mb-12 text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-[#701A75] font-mono block mb-2">
              The Zaria Reboot Experience
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#2E1065] font-display tracking-tight">
              Why Hangout with SMD? Reflect • Reset • Refocus
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
              Designed specifically for intentional young professionals, students, and youth leaders in Zaria, this exclusive hangout provides a safe, inspiring environment to review your trajectory, shed mental clutter, and build clarity for the new year.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="p-8 bg-purple-50/60 border border-purple-100 rounded-2xl space-y-3">
              <span className="text-xs font-mono font-bold text-[#701A75]">01 / REFLECT</span>
              <h3 className="text-lg font-bold text-[#2E1065] font-display">Honest Self-Evaluation</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Look back at your wins, lessons, and missed opportunities with zero judgment. Gain true self-awareness regarding your habits and growth pillars.
              </p>
            </div>

            <div className="p-8 bg-purple-50/60 border border-purple-100 rounded-2xl space-y-3">
              <span className="text-xs font-mono font-bold text-[#701A75]">02 / RESET</span>
              <h3 className="text-lg font-bold text-[#2E1065] font-display">Shedding Toxic Pressures</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Release societal expectations, borrowed identities, and mental fatigue. Re-establish your core values and spiritual foundation.
              </p>
            </div>

            <div className="p-8 bg-purple-50/60 border border-purple-100 rounded-2xl space-y-3">
              <span className="text-xs font-mono font-bold text-[#701A75]">03 / REFOCUS</span>
              <h3 className="text-lg font-bold text-[#2E1065] font-display">Intentional Execution</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Build practical systems for goals, time management, and meaningful relationships so your plans for 2027 translate into undeniable results.
              </p>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* REGISTRATION & PAYMENT SECTION */}
      <section className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200/80" id="register-form">
        <PageContainer>
          <div className="max-w-4xl mx-auto">
            
            <div className="text-center mb-12 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-[#701A75] font-mono block">
                Secure Your Seat
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#2E1065] font-display tracking-tight">
                Hangout with SMD 2027 Registration Portal
              </h2>
              <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
                Registration fee is <strong className="text-slate-900 font-bold">₦4,000</strong>. Only 20 seats available. Complete the form and bank transfer below to secure your entry pass and venue details.
              </p>
            </div>

            {successTicket ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border-2 border-[#701A75] rounded-3xl p-8 sm:p-10 shadow-xl text-center space-y-6"
              >
                <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 size={36} />
                </div>
                
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-[#701A75] uppercase tracking-wider">
                    Registration Submitted Successfully!
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#2E1065] font-display">
                    Welcome Aboard, {successTicket.fullName}!
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Your registration reference is <strong className="text-slate-900 font-mono font-bold">{successTicket.referenceNumber}</strong>. Please ensure you have completed your ₦4,000 transfer to finalize your seat verification.
                  </p>
                </div>

                <div className="p-6 bg-purple-50 border border-purple-200 rounded-2xl max-w-lg mx-auto text-left space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[#2E1065] border-b border-purple-200 pb-2">
                    <span>Payment Verification Instructions</span>
                    <span className="font-mono text-[#701A75]">Fee: ₦4,000</span>
                  </div>
                  <ul className="text-xs space-y-2 text-slate-700">
                    <li>• Transfer ₦4,000 to <strong>{SMD_BANK_DETAILS.accountNumber}</strong> ({SMD_BANK_DETAILS.accountName}, {SMD_BANK_DETAILS.bankName}).</li>
                    <li>• Send your transfer receipt or teller reference via WhatsApp to <strong>{SMD_BANK_DETAILS.supportPhone}</strong> with your name and reference <strong>{successTicket.referenceNumber}</strong>.</li>
                    <li>• Once verified by our admin team, your exact Zaria venue invite will be dispatched to <strong>{successTicket.email}</strong>.</li>
                  </ul>
                </div>

                <div className="pt-4 flex flex-wrap justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSuccessTicket(null)}
                    className="px-6 py-3 bg-[#2E1065] text-white text-xs font-bold rounded-xl hover:bg-[#1e0b44] transition-colors cursor-pointer"
                  >
                    Register Another Participant
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Bank Transfer Guide Box */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs text-left">
                  <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <CreditCard size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-[#2E1065]">Bank Transfer Details</h3>
                      <p className="text-xs text-slate-500">Official Payment Channel</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs sm:text-sm">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <span className="text-slate-400 font-medium block">Bank Name</span>
                      <span className="text-slate-900 font-bold">{SMD_BANK_DETAILS.bankName}</span>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <span className="text-slate-400 font-medium block">Account Name</span>
                      <span className="text-slate-900 font-bold">{SMD_BANK_DETAILS.accountName}</span>
                    </div>

                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-2">
                      <span className="text-purple-700 font-medium block">Account Number (Tap to Copy)</span>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-mono font-extrabold text-[#2E1065] tracking-wider">{SMD_BANK_DETAILS.accountNumber}</span>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="px-3 py-1.5 bg-[#701A75] text-white text-xs font-bold rounded-lg hover:bg-[#581c87] transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedAccount ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copiedAccount ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                      <span className="text-amber-900 font-bold block">Registration Fee</span>
                      <span className="text-2xl font-extrabold text-amber-800 font-mono">₦4,000</span>
                    </div>

                    <div className="pt-2 text-xs text-slate-500 space-y-1">
                      <p className="font-semibold text-slate-700">Need Assistance?</p>
                      <p>Call or WhatsApp <strong>08039809016</strong> for quick support from the organizing team.</p>
                    </div>
                  </div>
                </div>

                {/* Registration Form */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs text-left">
                  <form onSubmit={handleRegister} className="space-y-5">
                    
                    <div className="border-b border-slate-200 pb-4">
                      <h3 className="text-lg font-extrabold text-[#2E1065]">Participant Registration Form</h3>
                      <p className="text-xs text-slate-500">Fill in your details below to claim one of the remaining seats.</p>
                    </div>

                    {formError && (
                      <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Full Name *</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder="e.g. Oluwatimilehin Vincent"
                        required
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Email Address *</label>
                        <input
                          type="email"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="e.g. user@gmail.com"
                          required
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Phone Number *</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                          placeholder="e.g. 08031234567"
                          required
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">WhatsApp Number</label>
                        <input
                          type="tel"
                          value={whatsapp}
                          onChange={e => setWhatsapp(e.target.value)}
                          placeholder="For group link dispatch"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Category</label>
                        <select
                          value={profileType}
                          onChange={e => setProfileType(e.target.value)}
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        >
                          <option value="young_professional">Young Professional</option>
                          <option value="student">Undergraduate / Student</option>
                          <option value="corps_member">NYSC Corps Member</option>
                          <option value="entrepreneur">Entrepreneur / Founder</option>
                          <option value="other">Other Participant</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Bank Transfer Reference (Optional)</label>
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={e => setPaymentReference(e.target.value)}
                          placeholder="e.g. TRF-2027-98123 or Moniepoint Ref"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                            <Upload size={13} className="text-[#701A75]" />
                            <span>Payment Evidence (Image / PDF) <span className="text-red-500">*</span></span>
                          </label>
                          <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 shrink-0">
                            Max 5MB • Required
                          </span>
                        </div>

                        {paymentReceipt ? (
                          <div className="p-2.5 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isPdfReceipt || isPdfReceiptValue(paymentReceipt) ? (
                                <div className="w-10 h-10 rounded-lg border border-purple-300 shrink-0 bg-purple-100 flex items-center justify-center text-[#701A75]">
                                  <FileText size={20} />
                                </div>
                              ) : (
                                <img src={paymentReceipt} alt="Receipt preview" className="w-10 h-10 object-cover rounded-lg border border-purple-300 shrink-0 bg-white" />
                              )}
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-slate-800 truncate block">
                                  {receiptFileName || (isPdfReceipt ? "receipt.pdf" : "receipt.jpg")}
                                </span>
                                <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                                  <Check size={11} /> {isPdfReceipt ? "PDF Attached" : "Image Attached"}{receiptFileSize ? ` (${receiptFileSize})` : ""}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleRemoveReceipt}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Remove receipt"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-purple-200 hover:border-[#701A75] bg-purple-50/30 hover:bg-purple-50/60 rounded-xl cursor-pointer transition-colors text-slate-600 hover:text-[#701A75]">
                            {compressingImage ? (
                              <Loader2 size={16} className="animate-spin text-[#701A75]" />
                            ) : (
                              <Upload size={16} className="text-[#701A75]" />
                            )}
                            <span className="text-xs font-bold">
                              {compressingImage ? "Processing file..." : "Upload Image or PDF (Max 5MB)"}
                            </span>
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={handleReceiptFileChange}
                              disabled={compressingImage}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">What do you hope to gain from this Hangout?</label>
                      <textarea
                        rows={3}
                        value={expectations}
                        onChange={e => setExpectations(e.target.value)}
                        placeholder="Briefly share your reflections or goals for 2027..."
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || filledSlots >= TOTAL_SLOTS}
                      className="w-full py-4 bg-[#701A75] hover:bg-[#581c87] disabled:bg-slate-300 text-white font-bold text-sm rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          <span>Processing Registration...</span>
                        </>
                      ) : filledSlots >= TOTAL_SLOTS ? (
                        <span>All 20 Slots Fully Claimed</span>
                      ) : (
                        <>
                          <span>Submit Registration &amp; Claim Seat</span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>

                  </form>
                </div>

              </div>
            )}

          </div>
        </PageContainer>
      </section>

      {/* PAYMENT STATUS & TICKET CHECKER */}
      <section className="py-16 bg-white border-b border-slate-200/80">
        <PageContainer>
          <div className="max-w-2xl mx-auto bg-purple-50/50 border border-purple-200 rounded-3xl p-8 space-y-6 text-left">
            <div className="space-y-2 text-center">
              <span className="text-xs font-mono font-bold text-[#701A75] uppercase tracking-wider">
                Status Verification
              </span>
              <h3 className="text-xl font-extrabold text-[#2E1065] font-display">
                Check Your Hangout Ticket &amp; Approval Status
              </h3>
              <p className="text-xs text-slate-600">
                Already registered? Enter your email address or reference number below to check if your ₦4,000 payment has been verified.
              </p>
            </div>

            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={lookupQuery}
                onChange={e => setLookupQuery(e.target.value)}
                placeholder="Enter email or reference (e.g. SMD-2027-...)"
                className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
              />
              <button
                type="submit"
                disabled={searching}
                className="px-6 py-3 bg-[#2E1065] hover:bg-[#1e0b44] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {searching ? <Loader2 size={16} className="animate-spin" /> : <Ticket size={16} />}
                <span>Check Status</span>
              </button>
            </form>

            {lookupError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-white border-2 border-[#701A75] rounded-2xl space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Registration Ticket</span>
                    <h4 className="text-base font-extrabold text-[#2E1065]">{lookupResult.fullName}</h4>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono uppercase ${
                    lookupResult.paymentStatus === "verified" || lookupResult.status === "Approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}>
                    {lookupResult.paymentStatus === "verified" ? "Payment Verified" : "Payment Pending Approval"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">Reference No</span>
                    <span className="font-mono font-bold text-slate-900">{lookupResult.referenceNumber || lookupResult.registrationId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Email</span>
                    <span className="font-semibold text-slate-900">{lookupResult.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Phone</span>
                    <span className="font-semibold text-slate-900">{lookupResult.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Category</span>
                    <span className="font-semibold text-slate-900 capitalize">{lookupResult.profileType}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                  {lookupResult.paymentStatus === "verified" ? (
                    <p className="text-emerald-700 font-medium">✓ Your seat is confirmed! Venue details have been sent to your email.</p>
                  ) : (
                    <p className="text-amber-700 font-medium">⏳ Transfer proof received. Verification is in progress by our admin team (WhatsApp: 08039809016).</p>
                  )}
                </div>
              </motion.div>
            )}

          </div>
        </PageContainer>
      </section>

      {/* MOBILE STICKY BOTTOM REGISTER BAR */}
      <div className="sm:hidden fixed bottom-4 inset-x-4 z-40">
        <div className="bg-[#2E1065] border border-purple-400/30 text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md">
          <div className="pl-1">
            <span className="text-[10px] uppercase font-bold text-amber-300 block font-mono">Hangout with SMD</span>
            <span className="text-xs font-extrabold text-white">₦4,000 • {remainingSlots} slots left</span>
          </div>
          <button
            type="button"
            onClick={() => setIsRegisterModalOpen(true)}
            className="px-4 py-2.5 bg-[#701A75] hover:bg-[#581c87] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
          >
            <span>Register Now</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* INSTANT REGISTRATION POPUP MODAL */}
      <AnimatePresence>
        {isRegisterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsRegisterModalOpen(false)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-purple-200 overflow-hidden z-10 my-8 max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-[#2E1065] to-[#701A75] text-white p-6 sm:p-7 relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
                <div className="inline-flex items-center gap-2 bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase mb-2">
                  <span>Fast Registration</span>
                  <span>•</span>
                  <span>20 Slots Only</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold font-display">
                  Hangout with SMD 2027
                </h3>
                <p className="text-xs sm:text-sm text-purple-200 mt-1">
                  Zaria Reboot Edition • Saturday, 9th Jan 2027 • ₦4,000 Registration Fee
                </p>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-left">
                {successTicket ? (
                  <div className="p-6 bg-emerald-50 border-2 border-emerald-500 rounded-2xl text-center space-y-4">
                    <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
                      <CheckCircle2 size={36} />
                    </div>
                    <div>
                      <h4 className="text-2xl font-extrabold text-emerald-950 font-display">Seat Claim Initiated!</h4>
                      <p className="text-sm text-emerald-800 mt-1">
                        Thank you, <strong className="font-bold">{successTicket.fullName}</strong>! Your registration has been received.
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-emerald-200 max-w-sm mx-auto text-left space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Reference Number:</span>
                        <span className="font-mono font-bold text-slate-900">{successTicket.referenceNumber}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Attendee Email:</span>
                        <span className="font-medium text-slate-800">{successTicket.email}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Amount Due:</span>
                        <span className="font-bold text-emerald-700">₦4,000</span>
                      </div>
                    </div>

                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-950 space-y-2 text-left">
                      <p className="font-bold text-[#701A75]">Next Step: Complete Your ₦4,000 Transfer</p>
                      <p>
                        Transfer to <strong>{SMD_BANK_DETAILS.bankName}</strong> — <strong>{SMD_BANK_DETAILS.accountNumber}</strong> ({SMD_BANK_DETAILS.accountName}).
                      </p>
                      <p className="text-slate-600">
                        Send proof or inquiry to WhatsApp: <strong>08039809016</strong> or <strong>{SMD_BANK_DETAILS.supportPhone}</strong>.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterModalOpen(false);
                        setSuccessTicket(null);
                      }}
                      className="px-6 py-3 bg-[#701A75] hover:bg-[#581c87] text-white text-xs font-bold uppercase rounded-xl transition-colors cursor-pointer"
                    >
                      Close Window
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Bank Info Summary Box */}
                    <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase tracking-wider block">Official Payment Account</span>
                        <div className="text-sm font-bold text-[#2E1065]">
                          {SMD_BANK_DETAILS.bankName} • <span className="font-mono text-base">{SMD_BANK_DETAILS.accountNumber}</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          {SMD_BANK_DETAILS.accountName} • <strong className="text-slate-900">₦4,000</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAccount}
                        className="self-start sm:self-center px-4 py-2 bg-white hover:bg-purple-100 text-[#701A75] border border-purple-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        {copiedAccount ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        <span>{copiedAccount ? "Account Copied!" : "Copy Account"}</span>
                      </button>
                    </div>

                    {formError && (
                      <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <form onSubmit={handleRegister} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={e => setFullName(e.target.value)}
                            placeholder="e.g. Oluwatimilehin Vincent"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="e.g. you@example.com"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Phone Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            placeholder="e.g. 0803 123 4567"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            WhatsApp Number (Optional)
                          </label>
                          <input
                            type="tel"
                            value={whatsapp}
                            onChange={e => setWhatsapp(e.target.value)}
                            placeholder="e.g. 0803 123 4567"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Category</label>
                          <select
                            value={profileType}
                            onChange={e => setProfileType(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          >
                            <option value="young_professional">Young Professional / Career</option>
                            <option value="student">Student / Undergraduate</option>
                            <option value="entrepreneur">Entrepreneur / Founder</option>
                            <option value="creative_tech">Tech / Creative / Freelancer</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Bank Transfer Ref (Optional)</label>
                          <input
                            type="text"
                            value={paymentReference}
                            onChange={e => setPaymentReference(e.target.value)}
                            placeholder="e.g. TRF-2027-98123 or Moniepoint Ref"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                          />
                        </div>
                      </div>

                      {/* Receipt Upload in Modal */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                            <Upload size={13} className="text-[#701A75]" />
                            <span>Evidence of Payment (Image or PDF) <span className="text-red-500">*</span></span>
                          </label>
                          <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 shrink-0">
                            Max 5MB • Required
                          </span>
                        </div>

                        {paymentReceipt ? (
                          <div className="p-2.5 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isPdfReceipt || isPdfReceiptValue(paymentReceipt) ? (
                                <div className="w-10 h-10 rounded-lg border border-purple-300 shrink-0 bg-purple-100 flex items-center justify-center text-[#701A75]">
                                  <FileText size={20} />
                                </div>
                              ) : (
                                <img src={paymentReceipt} alt="Receipt preview" className="w-10 h-10 object-cover rounded-lg border border-purple-300 shrink-0 bg-white" />
                              )}
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-slate-800 truncate block">
                                  {receiptFileName || (isPdfReceipt ? "receipt.pdf" : "receipt.jpg")}
                                </span>
                                <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                                  <Check size={11} /> {isPdfReceipt ? "PDF attached" : "Image attached"}{receiptFileSize ? ` (${receiptFileSize})` : ""}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleRemoveReceipt}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Remove receipt"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-purple-200 hover:border-[#701A75] bg-purple-50/30 hover:bg-purple-50/60 rounded-xl cursor-pointer transition-colors text-slate-600 hover:text-[#701A75]">
                            {compressingImage ? (
                              <Loader2 size={16} className="animate-spin text-[#701A75]" />
                            ) : (
                              <Upload size={16} className="text-[#701A75]" />
                            )}
                            <span className="text-xs font-bold">
                              {compressingImage ? "Processing evidence file..." : "Upload Image or PDF Receipt (Max 5MB)"}
                            </span>
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={handleReceiptFileChange}
                              disabled={compressingImage}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">What do you hope to gain from this Hangout?</label>
                        <textarea
                          rows={2}
                          value={expectations}
                          onChange={e => setExpectations(e.target.value)}
                          placeholder="Briefly share your reflections or goals for 2027..."
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#701A75]"
                        ></textarea>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || filledSlots >= TOTAL_SLOTS}
                        className="w-full py-4 bg-[#701A75] hover:bg-[#581c87] disabled:bg-slate-300 text-white font-bold text-sm rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            <span>Processing Registration...</span>
                          </>
                        ) : filledSlots >= TOTAL_SLOTS ? (
                          <span>All 20 Slots Fully Claimed</span>
                        ) : (
                          <>
                            <span>Complete Registration &amp; Claim Seat</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default SmdHangoutPage;
