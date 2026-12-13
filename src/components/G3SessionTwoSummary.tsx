/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PageContainer } from "./PageContainer";
import {
  Check,
  Copy,
  MessageCircle,
  ArrowRight,
  Compass,
  Clock,
  Shield,
  Users,
  RefreshCw,
  BookOpen,
  Share2,
  CheckCircle2,
  Sparkles,
  Brain,
  Target,
  Video,
  Award
} from "lucide-react";

type SummarySectionFilter = "ALL" | "OVERVIEW" | "RELEVANCE" | "PILLARS" | "QANDA";

interface G3SessionTwoSummaryProps {
  whatsappGroupUrl: string;
  onJumpToRegister: () => void;
}

const RELEVANCE_PILLARS = [
  {
    index: "01",
    name: "Skills (What Can You Do?)",
    icon: BookOpen,
    summary:
      "Money flows where value is exchanged. Certificates alone are no longer sufficient currencies of relevance in the 21st century.",
    actionPoint:
      "Develop depth and excellence in your core skills so your work sells itself, remaining teachable and eager to learn even from juniors."
  },
  {
    index: "02",
    name: "Capacity & Execution",
    icon: Target,
    summary:
      "Having a skill is different from having the capacity to deploy it. Knowledge is not power until paired with immediate action.",
    actionPoint:
      "Shorten the gap between learning and doing. Build projects, volunteer, and get hands-on experience without waiting for perfection."
  },
  {
    index: "03",
    name: "Adaptability & AI Mastery",
    icon: Brain,
    summary:
      "The easiest path to destruction is nonchalance toward events and technological shifts like AI. Your biggest threat is not AI itself, but a peer who is mastering AI.",
    actionPoint:
      "Throw away nonchalance ('I don't care' attitude). Embrace tools like ChatGPT, Claude, and AI video generators to multiply your output."
  },
  {
    index: "04",
    name: "People Relations & Value",
    icon: Users,
    summary:
      "People will forget what you wore or said, but they will never forget how you made them feel. Client retention depends heavily on relational intelligence.",
    actionPoint:
      "Treat every client and customer with genuine gratitude and warmth, transforming one-off buyers into loyal advocates."
  }
];

const PRICING_AND_CLIENT_TIPS = [
  {
    title: "Market Research & Baselines",
    description: "Understand general industry standard price ranges for your services before charging so you neither undercharge nor price yourself out."
  },
  {
    title: "Beginner vs. Expert Pricing",
    description: "Beginners may charge lower to enter the market and build proof of excellence, whereas exceptional proof of quality commands premium rates."
  },
  {
    title: "Peer Collaboration",
    description: "Make friends within your niche and openly discuss rate cards and challenges with trusted colleagues to navigate pricing confidence."
  }
];

const Q_AND_A_HIGHLIGHTS = [
  {
    question: "How do you manage and market multiple skills (e.g. video editor, designer, developer) without confusing clients?",
    answer: "Lead with one primary skill to build public visibility and community recognition, while stylishly mentioning your other service offerings in your CTAs or portfolio."
  },
  {
    question: "How do you deal with undercharging and overcome the fear of pricing your worth?",
    answer: "Do thorough market research, benchmark against trusted peers in your niche, and remember that proof of excellence and powerful packaging justify your rates."
  },
  {
    question: "How do you balance learning multiple skills as a perfectionist without burning out?",
    answer: "Shift your mindset from perfection to progress. Execution and consistency matter far more than endless preparation."
  }
];

export const G3SessionTwoSummary: React.FC<G3SessionTwoSummaryProps> = ({
  whatsappGroupUrl,
  onJumpToRegister
}) => {
  const [sectionFilter, setSectionFilter] = useState<SummarySectionFilter>("ALL");
  const [activePillarIndex, setActivePillarIndex] = useState<string>("01");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [checkedTakeaways, setCheckedTakeaways] = useState<number[]>([]);

  const handleCopyRegistrationLink = () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/g3#g3-register`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const toggleTakeaway = (idx: number) => {
    setCheckedTakeaways((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="bg-gradient-to-b from-purple-50/60 via-white to-purple-50/30 py-12 px-4 sm:px-6 rounded-3xl border border-purple-200/80 my-8 shadow-sm text-left">
      <PageContainer>
        
        {/* Header Badge & Title */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#2E1065] text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Sparkles size={14} className="animate-pulse" />
            <span>G3 Summit 3.0 • Session 2 Notes &amp; Summary</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#2E1065] font-display tracking-tight">
            The Relevance Question: Who You Become in a Changing World
          </h2>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Detailed notes and actionable takeaways from Session 2 hosted by <strong className="text-slate-900">Right-Minds Africa Hub</strong>, featuring guest speaker <strong className="text-[#701A75]">Miss Precious Okanume</strong> (Social Media Strategist &amp; Founder, Pregitals Global Ltd) and moderation by <strong className="text-slate-900">Abana Ogechi</strong>.
          </p>

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={handleCopyRegistrationLink}
              className="px-4 py-2 bg-white hover:bg-purple-50 text-[#701A75] border border-purple-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copiedLink ? "Link Copied to Clipboard!" : "Copy G3 Summit Link"}</span>
            </button>

            <a
              href={whatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              <MessageCircle size={14} />
              <span>Join WhatsApp Group</span>
            </a>

            <button
              onClick={onJumpToRegister}
              className="px-4 py-2 bg-[#701A75] hover:bg-[#581c87] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <span>Register for G3 Series</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Section Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8 border-b border-purple-200/60 pb-6">
          {(["ALL", "OVERVIEW", "RELEVANCE", "PILLARS", "QANDA"] as const).map((filterKey) => (
            <button
              key={filterKey}
              onClick={() => setSectionFilter(filterKey)}
              className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                sectionFilter === filterKey
                  ? "bg-[#2E1065] text-amber-300 shadow-sm"
                  : "bg-white hover:bg-purple-50 text-slate-700 border border-purple-200"
              }`}
            >
              {filterKey === "ALL" && "Complete Summary"}
              {filterKey === "OVERVIEW" && "1. Session Overview"}
              {filterKey === "RELEVANCE" && "2. The 4 Pillars"}
              {filterKey === "PILLARS" && "3. Pricing & Clients"}
              {filterKey === "QANDA" && "4. Q & A Highlights"}
            </button>
          ))}
        </div>

        {/* SECTION 1: SESSION OVERVIEW */}
        {(sectionFilter === "ALL" || sectionFilter === "OVERVIEW") && (
          <div className="mb-12 bg-white rounded-3xl p-6 sm:p-8 border border-purple-200 shadow-xs space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#701A75] flex items-center justify-center font-bold">
                01
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase tracking-wider block">Opening &amp; Context</span>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#2E1065] font-display">
                  The Reality of AI and Changing Skill Demands
                </h3>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                Miss Precious Okanume opened the session by addressing the rapid pace of technological evolution in 2026. She posed a sobering question: <em>"Imagine waking up and discovering that 70 percent of the things you currently know how to do can be done by AI—would anyone still be willing to pay you?"</em>
              </p>
              <p>
                Degrees, certificates, and years of experience are valuable foundations, but they are no longer sufficient currencies of relevance in the 21st century. Competence and the ability to adapt quickly to changing tools (such as AI video generation, automated marketing, and AI architectural assistants) determine who thrives and who gets left behind.
              </p>
              <div className="p-4 bg-purple-50/80 rounded-2xl border border-purple-200 text-xs sm:text-sm text-[#2E1065] space-y-2">
                <p className="font-bold">🚨 The Danger of Nonchalance:</p>
                <p>
                  A nonchalant attitude (saying <em>"this AI stuff is just noise, they'll talk and stop"</em>) is the fastest path to career destruction and the downfall of formerly flourishing individuals and corporations (e.g. Nokia's delayed transition to touchscreens). Your biggest threat is not AI itself, but a peer who is actively mastering AI.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: THE FOUR PILLARS OF RELEVANCE */}
        {(sectionFilter === "ALL" || sectionFilter === "RELEVANCE") && (
          <div className="mb-12 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#701A75] flex items-center justify-center font-bold">
                02
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase tracking-wider block">Core Framework</span>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#2E1065] font-display">
                  The Four Pillars of Human Relevance in 2026
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {RELEVANCE_PILLARS.map((pillar) => {
                const IconComponent = pillar.icon;
                const isActive = activePillarIndex === pillar.index;
                return (
                  <div
                    key={pillar.index}
                    onClick={() => setActivePillarIndex(pillar.index)}
                    className={`bg-white rounded-3xl p-6 border transition-all cursor-pointer space-y-4 shadow-xs ${
                      isActive ? "border-[#701A75] ring-2 ring-purple-100 bg-purple-50/20" : "border-slate-200 hover:border-purple-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#2E1065] text-amber-300 flex items-center justify-center font-mono font-bold text-sm">
                          {pillar.index}
                        </div>
                        <h4 className="text-base font-extrabold text-[#2E1065]">{pillar.name}</h4>
                      </div>
                      <IconComponent size={20} className="text-[#701A75]" />
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {pillar.summary}
                    </p>

                    <div className="pt-3 border-t border-slate-100 text-xs text-[#701A75] font-semibold flex items-center gap-1.5">
                      <span>💡 Actionable Step:</span>
                      <span className="text-slate-700 font-normal">{pillar.actionPoint}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 3: PRICING, CLIENTS & SKILL BALANCING */}
        {(sectionFilter === "ALL" || sectionFilter === "PILLARS") && (
          <div className="mb-12 bg-white rounded-3xl p-6 sm:p-8 border border-purple-200 shadow-xs space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#701A75] flex items-center justify-center font-bold">
                03
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase tracking-wider block">Freelance &amp; Business Mastery</span>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#2E1065] font-display">
                  Pricing Strategies &amp; Multi-Skilled Positioning
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PRICING_AND_CLIENT_TIPS.map((tip, idx) => (
                <div key={idx} className="p-5 bg-purple-50/50 rounded-2xl border border-purple-200 space-y-2">
                  <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase">Strategy #{idx + 1}</span>
                  <h4 className="text-sm font-extrabold text-[#2E1065]">{tip.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{tip.description}</p>
                </div>
              ))}
            </div>

            <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-950 space-y-2">
              <p className="font-bold text-amber-900">✨ Pro Tip on Client Retention:</p>
              <p>
                People will forget how expensive your clothes looked or what you wore, but they will never forget how you made them feel. Always express deep gratitude and warmth when clients support your business—even on smaller purchases—to turn them into lifelong advocates.
              </p>
            </div>
          </div>
        )}

        {/* SECTION 4: Q & A HIGHLIGHTS */}
        {(sectionFilter === "ALL" || sectionFilter === "QANDA") && (
          <div className="mb-12 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#701A75] flex items-center justify-center font-bold">
                04
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#701A75] uppercase tracking-wider block">Interactive Segment</span>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#2E1065] font-display">
                  Key Q &amp; A Insights &amp; Mentorship
                </h3>
              </div>
            </div>

            <div className="space-y-4">
              {Q_AND_A_HIGHLIGHTS.map((qa, index) => (
                <div key={index} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-[#701A75] text-[10px] font-mono font-bold shrink-0 mt-0.5">
                      Q{index + 1}
                    </span>
                    <h4 className="text-sm font-extrabold text-[#2E1065]">{qa.question}</h4>
                  </div>
                  <div className="pl-7 border-l-2 border-[#701A75]/30 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    <p>{qa.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Takeaway Checklists */}
        <div className="bg-[#2E1065] text-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-mono font-bold text-amber-300 uppercase tracking-widest block">
              Personal Action Plan
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold font-display">
              G3 Session 2 Takeaway Checklist
            </h3>
            <p className="text-xs text-purple-200">
              Check off each action step as you review your notes and prepare for the upcoming week of the summit.
            </p>
          </div>

          <div className="space-y-3">
            {[
              "Audit my current skill stack and identify gaps where AI can amplify my productivity.",
              "Commit to executing immediately rather than waiting for perfection or getting stuck in endless theory.",
              "Improve my people relationship skills and make every client/customer feel valued.",
              "Benchmark my pricing against industry standards and communicate my value with confidence.",
              "Share the G3 Summit registration link on my social media statuses to invite others."
            ].map((text, idx) => {
              const isChecked = checkedTakeaways.includes(idx);
              return (
                <div
                  key={idx}
                  onClick={() => toggleTakeaway(idx)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                    isChecked ? "bg-emerald-900/40 border-emerald-500/50 text-emerald-100" : "bg-white/5 border-white/10 hover:bg-white/10 text-purple-100"
                  }`}
                >
                  <div className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    isChecked ? "bg-emerald-500 border-emerald-400 text-white" : "border-white/30 bg-transparent"
                  }`}>
                    {isChecked && <Check size={14} className="stroke-[3]" />}
                  </div>
                  <span className={`text-xs sm:text-sm font-medium ${isChecked ? "line-through opacity-90" : ""}`}>
                    {text}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-purple-200">
              {checkedTakeaways.length} of 5 action items completed. Keep growing!
            </div>
            <button
              onClick={onJumpToRegister}
              className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold uppercase rounded-xl transition-colors cursor-pointer shadow-md inline-flex items-center gap-2"
            >
              <span>Continue G3 Summit Journey</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

      </PageContainer>
    </div>
  );
};

export default G3SessionTwoSummary;
