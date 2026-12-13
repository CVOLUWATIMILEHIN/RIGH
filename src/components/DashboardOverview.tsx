import React from "react";
import { 
  Users, 
  MapPin, 
  Activity, 
  Award, 
  ShieldAlert,
  ArrowUpRight,
  Clock,
  Volume2,
  ChevronRight,
  Sparkles,
  GraduationCap
} from "lucide-react";
import { Registration, VisitorCheckIn, getAdminWelcomeName } from "../lib/db";
import AdminAnalytics from "./AdminAnalytics";

interface DashboardOverviewProps {
  registrations: Registration[];
  visitorCheckins: VisitorCheckIn[];
  isSuperAdmin: boolean;
  currentEmail?: string;
  currentAdminName?: string;
  onNavigateTab: (tab: "dashboard" | "reg-cii" | "reg-rma" | "reg-g3" | "visitors-live" | "visitors-analytics" | "user-management" | "security" | "activity" | "settings") => void;
  onQuickCreateMember: () => void;
  onQuickCreateAnnouncement: () => void;
}

export default function DashboardOverview({
  registrations,
  visitorCheckins,
  isSuperAdmin,
  currentEmail,
  currentAdminName,
  onNavigateTab,
  onQuickCreateMember,
  onQuickCreateAnnouncement
}: DashboardOverviewProps) {
  const welcomeName = getAdminWelcomeName(currentEmail, currentAdminName);

  // Totals calculations
  const totalCount = registrations.length;
  const ciiCount = registrations.filter(r => r.profileType?.startsWith("cii")).length;
  const g3Count = registrations.filter(
    r =>
      r.programType?.toLowerCase() === "g3" ||
      r.profileType?.toLowerCase() === "g3" ||
      (r.programName || "").toLowerCase().includes("g3") ||
      (r.registrationId || "").toUpperCase().startsWith("G3")
  ).length;
  const nyscCount = registrations.filter(r => r.profileType === "corps_member").length;
  const studentCount = registrations.filter(r => r.profileType === "student").length;
  const teenCount = registrations.filter(r => r.profileType === "teen").length;
  const mentorCount = registrations.filter(r => r.profileType === "mentor").length;

  const todayStr = new Date().toDateString();
  const todaysRegistrationsCount = registrations.filter(r => {
    try {
      return new Date(r.registeredAt).toDateString() === todayStr;
    } catch (e) {
      return false;
    }
  }).length;

  const pendingApprovals = registrations.filter(r => r.paymentStatus === "pending").slice(0, 4);
  const recentRegistrations = registrations.slice(0, 5);

  const kpis = [
    {
      title: "Total Nominees",
      value: totalCount,
      change: "All programs",
      color: "border-l-blue-600 text-blue-600 bg-blue-50/20",
      icon: Users
    },
    {
      title: "G3 Summit",
      value: g3Count,
      change: "2026/2027 Cohort",
      color: "border-l-orange-500 text-orange-600 bg-orange-50/20",
      icon: Sparkles
    },
    {
      title: "CII Registrations",
      value: ciiCount,
      change: "Corper Impact",
      color: "border-l-rose-500 text-rose-500 bg-rose-50/20",
      icon: Award
    },
    {
      title: "Today's Registrations",
      value: todaysRegistrationsCount,
      change: "Active cycle",
      color: "border-l-emerald-600 text-emerald-600 bg-emerald-50/20",
      icon: Clock
    },
    {
      title: "Youth & Corps",
      value: nyscCount + studentCount + teenCount,
      change: "Students, Corps & Teens",
      color: "border-l-amber-500 text-amber-600 bg-amber-50/20",
      icon: GraduationCap
    },
    {
      title: "Approved Mentors",
      value: mentorCount,
      change: "Active mentors",
      color: "border-l-purple-500 text-purple-600 bg-purple-50/20",
      icon: MapPin
    }
  ];

  return (
    <div className="space-y-8 animate-[fadeIn_0.2s_ease-out]">

      {/* 1. Welcoming Hero */}
      <div className="bg-[#0A1A14] bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#133F31] via-[#0A1A14] to-[#040C0A] text-white p-6 sm:p-8 rounded-[2rem] border border-[#152e25] relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-xl shadow-emerald-990/5">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-700/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="space-y-2 text-left relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400/10 text-amber-300 rounded-full border border-amber-400/20 text-[10px] font-black tracking-widest uppercase">
            <Sparkles size={10} className="text-amber-400" />
            ADMIN EXECUTIVE CENTRE
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight font-display text-slate-100">
            Welcome, {welcomeName}
          </h2>
          <p className="text-xs text-slate-400 font-medium leading-relaxed">
            Manage G3 Summit participants, CII and RMA registrations, Google Meet sessions, team roles, and announcements from one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 relative z-10 w-full sm:w-auto shrink-0">
          <button
            onClick={() => onNavigateTab("reg-g3")}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-orange-500 hover:bg-orange-400 text-white font-black rounded-xl text-2xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/25"
          >
            <Sparkles size={12} className="stroke-[2.5]" />
            <span>G3 Summit</span>
            <span className="px-1.5 py-0.5 bg-black/25 rounded-md font-mono text-[10px] leading-none">
              {g3Count}
            </span>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => onNavigateTab("security")}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-black rounded-xl text-2xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-emerald-400/30"
            >
              <ShieldAlert size={12} />
              Core Team Roles
            </button>
          )}

          <button
            onClick={onQuickCreateMember}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-2xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-amber-400/15"
          >
            <Users size={12} className="stroke-[2.5]" />
            New Dossier
          </button>

          <button
            onClick={onQuickCreateAnnouncement}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-white/10 hover:bg-white/15 text-slate-100 font-black rounded-xl text-2xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-white/10"
          >
            <Volume2 size={12} />
            Post Notice
          </button>
        </div>
      </div>

      {/* 2. Compact Uniform KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {kpis.map((kpi, idx) => {
          const IconComponent = kpi.icon;
          return (
            <div 
              key={idx} 
              className={`p-4 rounded-2xl bg-white/75 dark:bg-[#141E1A]/45 border border-slate-150 dark:border-slate-800/80 shadow-xs flex flex-col justify-between glass-premium premium-card-glow border-l-4 ${kpi.color} text-left`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-450 uppercase tracking-wider font-sans truncate pr-1">
                  {kpi.title}
                </span>
                <span className="p-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800">
                  <IconComponent size={12} className="text-slate-500 dark:text-slate-400" />
                </span>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-slate-900 dark:text-white font-display leading-none">
                  {kpi.value}
                </span>
                <div className="flex items-center gap-1 mt-1 text-[9.5px] font-bold text-emerald-600 dark:text-amber-500">
                  <ArrowUpRight size={10} />
                  <span>{kpi.change}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Middle Section: Distribution Charts & Action Center */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Analytics Distribution Graphs (takes 2 cols) */}
        <div className="lg:col-span-2 space-y-4 text-left">
          <div className="flex justify-between items-center bg-white/75 dark:bg-[#141E1A]/40 p-4 rounded-xl border border-slate-150 dark:border-slate-800 glass-premium">
            <h3 className="text-xs font-black uppercase text-slate-800 dark:text-white tracking-wider">REGISTRY DISTRIBUTIONS</h3>
            <button 
              onClick={() => onNavigateTab("reg-cii")}
              className="text-[11px] font-black text-[#103D2E] dark:text-amber-450 hover:underline uppercase flex items-center gap-1 cursor-pointer"
            >
              View Full Datagrid
              <ChevronRight size={12} />
            </button>
          </div>
          <AdminAnalytics 
            registrations={registrations}
            onSelectFilter={() => {}}
            activeProfileFilter="all"
            activeLocationFilter="all"
          />
        </div>

        {/* Action Center: Pending Verifications & Quick Launch Shortcuts (takes 1 col) */}
        <div className="space-y-6 text-left">

          {/* Pending Verifications */}
          <div className="bg-white/75 dark:bg-[#141E1A]/40 p-5 rounded-2xl border border-slate-150 dark:border-slate-800 glass-premium shadow-xs space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between items-center">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-[#E76F51]" />
                PENDING VERIFICATIONS
              </h4>
              <span className="px-2 py-0.5 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded-md font-mono text-[9px] font-black uppercase border border-rose-100 dark:border-rose-900">
                Action Required
              </span>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-900/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-2xs">
                All receipts verified. No pending approvals found.
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingApprovals.map((p) => (
                  <div 
                    key={p.id} 
                    className="p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/10 flex items-center justify-between text-xs hover:bg-[#FAF8F3]/50 dark:hover:bg-slate-800/50 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-800 dark:text-white truncate">{p.fullName}</p>
                      <p className="text-[10px] text-slate-450 dark:text-slate-400 truncate font-mono mt-0.5 uppercase tracking-wide">
                        {p.profileType} • {p.location}
                      </p>
                    </div>
                    <button 
                      onClick={() => onNavigateTab("reg-cii")}
                      className="px-2 py-1 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold rounded-lg text-[9px] uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Launch Shortcuts */}
          <div className="bg-white/75 dark:bg-[#141E1A]/40 p-5 rounded-2xl border border-slate-150 dark:border-slate-800 glass-premium shadow-xs space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
              QUICK LAUNCH SHORTCUTS
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onNavigateTab("reg-g3")}
                className="col-span-2 p-3 bg-orange-50 dark:bg-orange-950/30 hover:bg-orange-100/80 dark:hover:bg-orange-950/50 border border-orange-200 dark:border-orange-800/70 rounded-xl transition-all cursor-pointer text-left flex items-center justify-between gap-2 premium-card-glow"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0">
                    <Sparkles size={15} />
                  </div>
                  <div>
                    <span className="text-2xs font-black uppercase tracking-wide text-orange-950 dark:text-orange-200 block">
                      G3 Summit 2026/2027
                    </span>
                    <span className="text-[9.5px] text-orange-700 dark:text-orange-300/80 font-mono">
                      {g3Count} registered • Manage &amp; Broadcast
                    </span>
                  </div>
                </div>
                <ChevronRight size={14} className="text-orange-600 shrink-0" />
              </button>

              <button
                onClick={() => onNavigateTab("reg-cii")}
                className="p-3 bg-slate-50 dark:bg-slate-900/30 hover:bg-[#FAF8F3] dark:hover:bg-[#141E1A]/60 border border-slate-200 dark:border-slate-800 hover:border-[#103D2E]/35 rounded-xl transition-all cursor-pointer text-left premium-card-glow"
              >
                <Users size={16} className="text-[#103D2E] dark:text-amber-500 mb-2" />
                <span className="text-2xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-white block">Registry</span>
                <span className="text-[9px] text-slate-450 dark:text-slate-400 font-mono">Dossier records</span>
              </button>

              <button
                onClick={() => onNavigateTab("visitors-live")}
                className="p-3 bg-slate-50 dark:bg-slate-900/30 hover:bg-[#FAF8F3] dark:hover:bg-[#141E1A]/60 border border-slate-200 dark:border-slate-800 hover:border-[#103D2E]/35 rounded-xl transition-all cursor-pointer text-left premium-card-glow"
              >
                <Activity size={16} className="text-[#E76F51] mb-2" />
                <span className="text-2xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-white block">Guestbook</span>
                <span className="text-[9px] text-slate-450 dark:text-slate-400 font-mono">Visitor check-ins</span>
              </button>

              {isSuperAdmin && (
                <button
                  onClick={() => onNavigateTab("security")}
                  className="p-3 bg-slate-50 dark:bg-slate-900/30 hover:bg-[#FAF8F3] dark:hover:bg-[#141E1A]/60 border border-slate-200 dark:border-slate-800 hover:border-[#103D2E]/35 rounded-xl transition-all cursor-pointer text-left premium-card-glow"
                >
                  <ShieldAlert size={16} className="text-indigo-505 mb-2" />
                  <span className="text-2xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-white block">Core Team Roles</span>
                  <span className="text-[9px] text-slate-450 dark:text-slate-400 font-mono">Accounts &amp; roles</span>
                </button>
              )}

              <button
                onClick={() => onNavigateTab("settings")}
                className={`p-3 bg-slate-50 dark:bg-slate-900/30 hover:bg-[#FAF8F3] dark:hover:bg-[#141E1A]/60 border border-slate-200 dark:border-slate-800 hover:border-[#103D2E]/35 rounded-xl transition-all cursor-pointer text-left premium-card-glow ${!isSuperAdmin ? "col-span-2" : ""}`}
              >
                <Volume2 size={16} className="text-amber-500 mb-2" />
                <span className="text-2xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-white block">Banner Ticker</span>
                <span className="text-[9px] text-slate-450 dark:text-slate-400 font-mono">Site announcements</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 4. Bottom Section: Recent Registrations & Visitor Guestbook */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Registrations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs space-y-4 text-left">
          <div className="border-b border-slate-100 pb-2 flex justify-between items-center">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5 font-sans">
              <Users size={14} className="text-[#103D2E]" />
              RECENT REGISTRATIONS
            </h4>
            <button 
              onClick={() => onNavigateTab("reg-rma")}
              className="text-[11px] font-black text-[#103D2E] hover:underline uppercase flex items-center gap-1 cursor-pointer"
            >
              View All
              <ChevronRight size={12} />
            </button>
          </div>

          {recentRegistrations.length === 0 ? (
            <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/20 text-xs">
              No registrations recorded yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {recentRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex justify-between items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50/70 border border-transparent hover:border-slate-100 transition-all"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-slate-900 text-xs truncate">
                      {reg.fullName}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                      {(reg.programName || reg.profileType || "Member").toUpperCase()}
                      {reg.location ? ` • ${reg.location}` : ""}
                    </p>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-400 shrink-0 font-bold whitespace-nowrap">
                    {reg.registeredAt
                      ? new Date(reg.registeredAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
                      : "Recent"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visitor Guestbook Stream */}
        <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs space-y-4 text-left">
          <div className="border-b border-slate-100 pb-2 flex justify-between items-center">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5 font-sans">
              <Activity size={14} className="text-[#103D2E]" />
              VISITOR GUESTBOOK
            </h4>
            <button 
              onClick={() => onNavigateTab("visitors-live")}
              className="text-[11px] font-black text-[#103D2E] hover:underline uppercase flex items-center gap-1 cursor-pointer"
            >
              View Guestbook
              <ChevronRight size={12} />
            </button>
          </div>

          {visitorCheckins.length === 0 ? (
            <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/20 text-xs">
              No active website visitor check-ins found.
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[280px] overflow-y-auto pr-1">
              {visitorCheckins.slice(0, 5).map((item) => (
                <div 
                  key={item.id} 
                  className="flex justify-between items-start gap-4 p-2.5 rounded-xl hover:bg-slate-50/50 border border-transparent hover:border-slate-100 transition-all"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#103D2E] text-xs flex items-center gap-1.5">
                      {item.name}
                      <span className="font-normal text-[9.5px] text-slate-400 font-mono uppercase">
                        ({item.deviceType.split(" - ")[0]})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-1 italic">
                      &ldquo;{item.purpose}&rdquo;
                    </p>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-400 shrink-0 font-bold whitespace-nowrap">
                    {new Date(item.checkedInAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
