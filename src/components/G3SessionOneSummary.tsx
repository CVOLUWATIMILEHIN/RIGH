/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PageContainer } from "./PageContainer";
import { G3SessionVideoPlayer } from "./G3SessionVideoPlayer";
import { G3SessionRecord } from "../lib/db";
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
  CheckCircle2
} from "lucide-react";

type SummarySectionFilter = "ALL" | "OVERVIEW" | "IDENTITY" | "RESPONSIBILITY" | "REFLECTION";

interface G3SessionOneSummaryProps {
  whatsappGroupUrl: string;
  onJumpToRegister: () => void;
  sessionData?: G3SessionRecord;
  embedded?: boolean;
}

const IDENTITY_PRINCIPLES = [
  {
    index: "01",
    title: "Established in Christ",
    detail:
      "Build a deep spiritual anchor in God so your courage and self-worth flow from enduring convictions rather than shifting trends or public applause."
  },
  {
    index: "02",
    title: "Avoid Comparison (Pyramid Flow)",
    detail:
      "Focus on impacting one life at a time instead of measuring your timeline against viral milestones or peers—eliminating distraction and hurried living."
  },
  {
    index: "03",
    title: "Let Identity Inform Decisions",
    detail:
      "Use a clear sense of who you are to filter the opportunities you pursue, the boundaries you set, and the relationships you build or release."
  }
];

const RESPONSIBILITY_PILLARS = [
  {
    index: "01",
    name: "Growth",
    icon: BookOpen,
    summary:
      "Ask yourself honestly what you must learn, unlearn, and build in discipline and courage ahead of 2027.",
    actionPoint:
      "Personal development cannot be outsourced—actively upgrade skills in communication, project management, AI, graphic design, and everyday life skills."
  },
  {
    index: "02",
    name: "Decisions",
    icon: Compass,
    summary:
      "Life carries real trade-offs and risks; responsibility means owning the full consequences of the paths you choose.",
    actionPoint:
      "As shared from Gracious-Esther's personal journey returning to school, stay committed through demanding seasons rather than blaming circumstances."
  },
  {
    index: "03",
    name: "Time",
    icon: Clock,
    summary:
      "Audit where your hours and attention go each day, scheduling priorities with intention before another year slips by.",
    actionPoint:
      "Prepare early through December reflection ahead of the upcoming 40-day reinvention program starting in January."
  },
  {
    index: "04",
    name: "Environment",
    icon: Users,
    summary:
      "Be deliberate about the friendships, conversations, and rooms you allow to shape your mindset and standards.",
    actionPoint:
      "Surround yourself with purposeful voices who challenge your growth rather than performative spaces that erode your values."
  },
  {
    index: "05",
    name: "Mistakes",
    icon: RefreshCw,
    summary:
      "Acknowledge errors honestly, apologize where needed, make concrete adjustments, and refuse to shift blame.",
    actionPoint:
      "Break counterproductive and generational patterns through conscious accountability instead of rationalizing stagnation."
  }
];

const DEFAULT_REFLECTION_QUESTIONS = [
  "Who are you becoming as you step toward 2027?",
  "What are the three core values guiding your integrity over the next 5 to 15 years?",
  "What counterproductive pattern do you need to confront today?",
  "What personal responsibility have you been avoiding?",
  "What is one intentional action you will take in the next 7 days?"
];

const NEXT_STEPS_LIST = [
  {
    actor: "Participants & Group",
    task: "Share & Promote Summit",
    detail:
      "Repost the G3 Summit registration link and announce the ongoing series on your social statuses so incoming members can register and join."
  },
  {
    actor: "Participants",
    task: "Drop Session Feedback",
    detail:
      "Share your honest takeaways and reflection notes in the official WhatsApp community chat, where the recording and session nuggets are posted."
  },
  {
    actor: "Right-Minds Africa Hub & Moderation Team",
    task: "Next Week Speaker Reveal & Intro Prep",
    detail:
      "Next speaker details are shared with Abana Ogechi ahead of the public reveal and speaker background preparation for Session 2."
  }
];

export const G3SessionOneSummary: React.FC<G3SessionOneSummaryProps> = ({
  whatsappGroupUrl,
  onJumpToRegister,
  sessionData,
  embedded = false
}) => {
  const [sectionFilter, setSectionFilter] = useState<SummarySectionFilter>("ALL");
  const [activePillarIndex, setActivePillarIndex] = useState<string>("01");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [checkedQuestions, setCheckedQuestions] = useState<number[]>([]);

  const dateLabel = sessionData?.dateLabel || "Saturday, December 5, 2026";
  const sessionTitle =
    sessionData?.sessionTitle ||
    "The Relevance of Identity, Self-Awareness & Personal Responsibility";
  const overview =
    sessionData?.overview ||
    "Session 1 opened G3 Summit 3.0 with a grounding challenge: amidst rapid technological shifts like AI and relentless social pressure, relevance belongs to those who know who they are and take ownership of who they are becoming.";
  const moderatorName = sessionData?.moderatorName || "Godstime Greg";
  const speakerName = sessionData?.speakerName || "Gracious-Esther Uruawuike";
  const speakerRole = sessionData?.speakerRole || "Founder, RMA Hub";

  const resolvedPillars = RESPONSIBILITY_PILLARS.map((fallback, idx) => {
    const edited = sessionData?.pillars?.[idx];
    return edited
      ? {
          ...fallback,
          index: edited.index || fallback.index,
          name: edited.name || fallback.name,
          summary: edited.summary || fallback.summary,
          actionPoint: edited.actionPoint || fallback.actionPoint
        }
      : fallback;
  });

  const extraPillars =
    sessionData?.pillars && sessionData.pillars.length > RESPONSIBILITY_PILLARS.length
      ? sessionData.pillars.slice(RESPONSIBILITY_PILLARS.length).map((p, idx) => ({
          index: p.index || `0${RESPONSIBILITY_PILLARS.length + idx + 1}`,
          name: p.name,
          icon: Compass,
          summary: p.summary,
          actionPoint: p.actionPoint
        }))
      : [];

  const allPillars = [...resolvedPillars, ...extraPillars];

  const resolvedPrinciples = IDENTITY_PRINCIPLES.map((fallback, idx) => {
    const edited = sessionData?.pricingTips?.[idx];
    return edited
      ? {
          index: fallback.index,
          title: edited.title || fallback.title,
          detail: edited.description || fallback.detail
        }
      : fallback;
  });

  const reflectionQuestions =
    sessionData?.takeaways && sessionData.takeaways.length > 0
      ? sessionData.takeaways
      : DEFAULT_REFLECTION_QUESTIONS;

  const handleCopyRegistrationLink = () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/g3#g3-register`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const toggleQuestion = (idx: number) => {
    setCheckedQuestions((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const showSection = (key: Exclude<SummarySectionFilter, "ALL">) =>
    sectionFilter === "ALL" || sectionFilter === key;

  const activePillar =
    allPillars.find((p) => p.index === activePillarIndex) || allPillars[0];

  const content = (
    <div className="space-y-8 text-left">
      {/* Editorial Masthead */}
      <div className="border-b border-slate-200 pb-8 space-y-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500">
          <span className="font-semibold text-brand-orange">Session 01 Recap</span>
          <span aria-hidden="true">·</span>
          <span>{dateLabel}</span>
          <span aria-hidden="true">·</span>
          <span>G3 Summit 3.0 — Right-Minds Africa Hub</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight leading-tight text-balance">
              {sessionTitle}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
              {overview}
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2.5">
            <button
              type="button"
              onClick={handleCopyRegistrationLink}
              className="px-4 py-2.5 bg-white hover:bg-slate-100 text-brand-blue border border-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copiedLink ? "Summit Link Copied" : "Share Summit Link"}</span>
            </button>
            <a
              href={whatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <MessageCircle size={14} />
              <span>Recording &amp; Nuggets</span>
            </a>
          </div>
        </div>

        {/* Clean Accession / Credits Bar */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-t border-slate-200/80 text-xs">
          <div>
            <dt className="text-slate-400 font-medium">Host &amp; Moderator</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">{moderatorName}</dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Keynote Speaker</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              {speakerName} · {speakerRole}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Featured Voices</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              Abana Ogechi · Oluwatimilehin Vincent · Celestina
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Core Series Pillars</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              God · Growth · Goals (3-Year Series)
            </dd>
          </div>
        </dl>
      </div>

      {/* Session 1 Video Player */}
      <G3SessionVideoPlayer
        videoUrl={sessionData?.videoUrl}
        videoTitle={sessionData?.videoTitle || "G3 Summit 3.0 — Session 1 Recording (Dec 5, 2026)"}
        sessionLabel="Session 01"
        speakerName={speakerName}
        dateLabel={dateLabel}
        whatsappGroupUrl={whatsappGroupUrl}
      />

      {/* Interactive Chapter Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(
            [
              { id: "ALL", label: "Full Session Summary" },
              { id: "OVERVIEW", label: "01. Opening & Context" },
              { id: "IDENTITY", label: "02. Identity & 3 Principles" },
              { id: "RESPONSIBILITY", label: "03. 5 Areas of Responsibility" },
              { id: "REFLECTION", label: "04. Reflection & Next Steps" }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionFilter === tab.id
                  ? "bg-white text-brand-blue shadow-xs"
                  : "text-slate-600 hover:text-brand-blue"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 font-medium tabular-nums">
          {checkedQuestions.length}/{reflectionQuestions.length} reflection prompts reviewed
        </span>
      </div>

      {/* CHAPTER 01: OPENING, HISTORY & EMOTIONAL CHECK-IN */}
      {showSection("OVERVIEW") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-semibold text-brand-orange">
                01. Summit Opening &amp; Theme Introduction
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                Why December Matters More Than January 1st Resolutions
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                Moderator <strong className="text-slate-900">Godstime Greg</strong> opened G3 Series 3.0 by welcoming participants and inviting open introductions—highlighting <strong className="text-slate-900">Abana Ogechi</strong> welcoming attendees and <strong className="text-slate-900">Oluwatimilehin Vincent</strong> introducing themselves as a product designer and product developer. Held every Saturday in December and the first Saturday of January, G3 prepares participants to keep pace with technological shifts like AI without losing their grounding.
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                Introduced as a growth mindset and performance coach, social media impact enthusiast, and founder of Right-Minds Africa Hub (which oversees <strong className="text-slate-900">CII</strong> and <strong className="text-slate-900">Right-Minded Students</strong> for teenagers), <strong className="text-slate-900">Gracious-Esther Uruawuike</strong> explained that G3—<em>God, Growth, Goals</em>—began three years ago so people initiate meaningful change in December rather than waiting for short-lived January resolutions.
              </p>
            </div>

            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h4 className="text-sm font-bold text-brand-blue">
                  Participant Check-In &amp; Honest Self-Assessment
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Before diving into the teaching, participants were asked to share the event link and answer honestly how they were feeling in that moment:
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 border-t border-slate-200 pt-3">
                <li className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-900">Oluwatimilehin Vincent</span>
                  <span className="text-slate-500 text-right">Good, though stressed from deadlines</span>
                </li>
                <li className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-900">Celestina</span>
                  <span className="text-slate-500 text-right">Feeling fine</span>
                </li>
                <li className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-900">Fellow Participant</span>
                  <span className="text-slate-500 text-right">Honestly feeling sad</span>
                </li>
              </ul>
              <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
                Takeaway: Naming how you truly feel without bias is a practical sign of emotional maturity and real self-understanding.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 02: IDENTITY, BORROWED IDENTITY & THREE CORE PRINCIPLES */}
      {showSection("IDENTITY") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-slate-200 pb-8">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-semibold text-brand-orange">
                02. Identity vs. Borrowed Identity
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                Don&apos;t Shrink Into Borrowed Identity for Viral Attention
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                Using an interactive demonstration with a water bottle and a book, Gracious-Esther defined <strong className="text-slate-900">identity</strong> as the capacity to state clearly who you are without confusion or overthinking. Identity extends far beyond names, qualifications, or wealth—it encompasses your values, beliefs, principles, convictions, strengths, weaknesses, interests, and decisions, shaped around a 5, 10, or 15-year vision of integrity (such as a <strong className="text-slate-900">P2B</strong> value system).
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                A major limitation among Gen Z today is living <strong className="text-slate-900">borrowed identities</strong>—chasing viral exposure, online validation, or arbitrary social milestones like moving out at 23 or making a first million at 21. You were not created to contort yourself to fit society; strong self-knowledge anchors you to navigate AI and modern shifts without abandoning your principles.
              </p>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="py-5 border-y border-slate-200 space-y-2">
                <p className="font-display text-lg sm:text-xl italic font-semibold text-brand-blue leading-snug">
                  “Strong identity acts as an anchor connecting individuals to purpose—helping you set boundaries and stay authentic rather than performative.”
                </p>
                <span className="block text-xs text-slate-500">
                  Gracious-Esther Uruawuike · Keynote Address, Session 1
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Developing a clear sense of self does not mean isolating from society—it ensures that your values, convictions, and God-given purpose shape how you engage the world.
              </p>
            </div>
          </div>

          {/* Three Principles */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-base sm:text-lg font-bold text-brand-blue">
                Three Core Principles for Intentional Identity Building
              </h4>
              <span className="text-xs text-slate-500">
                Deliberate formation rather than accidental conformity
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {resolvedPrinciples.map((principle) => (
                <div
                  key={principle.index}
                  className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5"
                >
                  <span className="text-xs font-mono font-bold text-brand-orange tabular-nums block">
                    Principle {principle.index}
                  </span>
                  <h5 className="text-base font-extrabold text-brand-blue font-display">
                    {principle.title}
                  </h5>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {principle.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 03: SELF-AWARENESS & 5 AREAS OF PERSONAL RESPONSIBILITY */}
      {showSection("RESPONSIBILITY") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-slate-200 pb-6">
            <div className="lg:col-span-6 space-y-2.5">
              <div className="text-xs font-semibold text-brand-orange">
                03. From Self-Awareness to Action
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                The {allPillars.length} Areas of Personal Responsibility
              </h3>
            </div>
            <div className="lg:col-span-6 space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <p>
                <strong className="text-slate-900">Self-awareness</strong> is recognizing your thoughts, emotions, behaviors, strengths, weaknesses, and how your actions impact others—conducting honest daily evaluations rather than mistaking stubbornness for strength.
              </p>
              <p>
                Because awareness without execution leaves people stuck, <strong className="text-slate-900">personal responsibility</strong> means owning your responses across five vital areas as we prepare for 2027.
              </p>
            </div>
          </div>

          {/* Interactive Pillar Selector + Detail View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              {allPillars.map((pillar) => {
                const IconComp = pillar.icon;
                const isSelected = activePillar.index === pillar.index;
                return (
                  <button
                    key={pillar.index}
                    type="button"
                    onClick={() => setActivePillarIndex(pillar.index)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-brand-blue text-white border-brand-blue"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                          isSelected ? "text-brand-orange" : "text-slate-400"
                        }`}
                      >
                        {pillar.index}
                      </span>
                      <span className="text-sm font-bold truncate">{pillar.name}</span>
                    </div>
                    <IconComp
                      size={16}
                      className={isSelected ? "text-brand-orange shrink-0" : "text-slate-400 shrink-0"}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-xs font-mono text-brand-orange font-bold tabular-nums block">
                    Area {activePillar.index} of 0{allPillars.length}
                  </span>
                  <h4 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display mt-0.5">
                    Personal Responsibility: {activePillar.name}
                  </h4>
                </div>
                <Shield size={22} className="text-brand-blue/60 shrink-0" />
              </div>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {activePillar.summary}
              </p>

              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5">
                <span className="text-xs font-bold text-brand-blue block">
                  Practical Application for 2027
                </span>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {activePillar.actionPoint}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                {allPillars.map((p) => (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => setActivePillarIndex(p.index)}
                    className={`cursor-pointer transition-colors ${
                      p.index === activePillar.index
                        ? "text-brand-orange font-bold underline underline-offset-4"
                        : "hover:text-brand-blue"
                    }`}
                  >
                    {p.index}. {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 04: REFLECTION QUESTIONS & COHORT NEXT STEPS */}
      {showSection("REFLECTION") && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reflection Questions */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="border-b border-slate-200 pb-4 space-y-1">
              <span className="text-xs font-semibold text-brand-orange block">
                04. Closing Self-Evaluation Prompts
              </span>
              <h3 className="text-xl font-extrabold text-brand-blue font-display">
                Five Questions to Answer Before Week 2
              </h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Do not spend your life chasing universal relevance while disconnecting from yourself. Click any prompt below as you reflect on it.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {reflectionQuestions.map((q, idx) => {
                const checked = checkedQuestions.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleQuestion(idx)}
                    className="w-full py-3.5 text-left flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors cursor-pointer rounded-lg px-2"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white border-slate-300 text-transparent"
                      }`}
                    >
                      <Check size={12} />
                    </span>
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-mono font-bold text-slate-400 tabular-nums mr-2">
                        0{idx + 1}.
                      </span>
                      <span
                        className={`text-sm font-medium leading-snug ${
                          checked ? "text-slate-500 line-through" : "text-slate-800"
                        }`}
                      >
                        {q}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Steps & Wrap-up Actions */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="border-b border-slate-200 pb-4 space-y-1">
              <span className="text-xs font-semibold text-brand-orange block">
                Cohort Next Steps &amp; Follow-Up
              </span>
              <h3 className="text-xl font-extrabold text-brand-blue font-display">
                Keep the Momentum Moving
              </h3>
              <p className="text-xs text-slate-500">
                Right-Minds Africa Hub thanked Gracious-Esther Uruawuike (economics graduate &amp; builder) and confirmed the session recording and takeaways are available in the group chat.
              </p>
            </div>

            <div className="space-y-4">
              {NEXT_STEPS_LIST.map((step, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <CheckCircle2 size={14} className="text-brand-orange shrink-0" />
                    <span className="font-bold text-brand-blue">{step.task}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{step.actor}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pl-5.5">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col gap-2.5">
              <a
                href={whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle size={15} />
                <span>Drop Session 1 Feedback on WhatsApp</span>
              </a>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyRegistrationLink}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Share2 size={13} />}
                  <span>{copiedLink ? "Link Copied" : "Copy Reg Link"}</span>
                </button>
                <button
                  type="button"
                  onClick={onJumpToRegister}
                  className="py-2.5 px-3 bg-brand-orange hover:bg-orange-600 text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Register Now</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div id="g3-session-1-summary" className="scroll-mt-24">
        {content}
      </div>
    );
  }

  return (
    <section
      id="g3-session-1-summary"
      className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200/80 scroll-mt-24 text-left"
    >
      <PageContainer>{content}</PageContainer>
    </section>
  );
};

export default G3SessionOneSummary;
