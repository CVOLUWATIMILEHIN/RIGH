/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PageContainer } from "./PageContainer";
import { G3SessionVideoPlayer } from "./G3SessionVideoPlayer";
import { G3SessionRecord, DEFAULT_G3_SESSIONS } from "../lib/db";
import {
  Check,
  Copy,
  MessageCircle,
  ArrowRight,
  Users,
  BookOpen,
  Brain,
  Target,
  Share2,
  Shield,
  MessageSquare
} from "lucide-react";

type SummarySectionFilter = "ALL" | "OVERVIEW" | "RELEVANCE" | "PILLARS" | "QANDA";

interface G3SessionTwoSummaryProps {
  whatsappGroupUrl: string;
  onJumpToRegister: () => void;
  sessionData?: G3SessionRecord;
  embedded?: boolean;
}

const DEFAULT_SESSION_2 = DEFAULT_G3_SESSIONS[1];

const PILLAR_ICONS = [BookOpen, Target, Brain, Users];

export const G3SessionTwoSummary: React.FC<G3SessionTwoSummaryProps> = ({
  whatsappGroupUrl,
  onJumpToRegister,
  sessionData,
  embedded = false
}) => {
  const [sectionFilter, setSectionFilter] = useState<SummarySectionFilter>("ALL");
  const [activePillarIndex, setActivePillarIndex] = useState<string>("01");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [checkedTakeaways, setCheckedTakeaways] = useState<number[]>([]);

  const dateLabel = sessionData?.dateLabel || DEFAULT_SESSION_2.dateLabel;
  const sessionTitle = sessionData?.sessionTitle || DEFAULT_SESSION_2.sessionTitle;
  const overview = sessionData?.overview || DEFAULT_SESSION_2.overview;
  const moderatorName = sessionData?.moderatorName || DEFAULT_SESSION_2.moderatorName || "Abana Ogechi";
  const speakerName = sessionData?.speakerName || DEFAULT_SESSION_2.speakerName;
  const speakerRole = sessionData?.speakerRole || DEFAULT_SESSION_2.speakerRole;

  const pillars =
    sessionData?.pillars && sessionData.pillars.length > 0
      ? sessionData.pillars.map((p, idx) => ({
          ...p,
          index: p.index || `0${idx + 1}`,
          icon: PILLAR_ICONS[idx % PILLAR_ICONS.length]
        }))
      : DEFAULT_SESSION_2.pillars.map((p, idx) => ({
          ...p,
          icon: PILLAR_ICONS[idx % PILLAR_ICONS.length]
        }));

  const pricingTips =
    sessionData?.pricingTips && sessionData.pricingTips.length > 0
      ? sessionData.pricingTips
      : DEFAULT_SESSION_2.pricingTips;

  const qAndA =
    sessionData?.qAndA && sessionData.qAndA.length > 0
      ? sessionData.qAndA
      : DEFAULT_SESSION_2.qAndA;

  const takeaways =
    sessionData?.takeaways && sessionData.takeaways.length > 0
      ? sessionData.takeaways
      : DEFAULT_SESSION_2.takeaways;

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

  const showSection = (key: Exclude<SummarySectionFilter, "ALL">) =>
    sectionFilter === "ALL" || sectionFilter === key;

  const activePillar =
    pillars.find((p) => p.index === activePillarIndex) || pillars[0];

  const content = (
    <div className="space-y-8 text-left">
      {/* Editorial Masthead */}
      <div className="border-b border-slate-200 pb-8 space-y-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500">
          <span className="font-semibold text-brand-orange">Session 02 Recap</span>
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
            <dt className="text-slate-400 font-medium">Guest Speaker</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              {speakerName} · {speakerRole}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Core Theme</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              Skills, AI Adaptability &amp; Pricing Value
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

      {/* Session 2 Video Player */}
      <G3SessionVideoPlayer
        videoUrl={sessionData?.videoUrl}
        videoTitle={sessionData?.videoTitle || "G3 Summit 3.0 — Session 2 Recording (Miss Precious Okanume)"}
        sessionLabel="Session 02"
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
              { id: "OVERVIEW", label: "01. AI Reality & Mindset" },
              { id: "RELEVANCE", label: "02. 4 Pillars of Relevance" },
              { id: "PILLARS", label: "03. Pricing & Client Value" },
              { id: "QANDA", label: "04. Q&A & Takeaways" }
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
          {checkedTakeaways.length}/{takeaways.length} action items completed
        </span>
      </div>

      {/* CHAPTER 01: AI REALITY & DANGER OF NONCHALANCE */}
      {showSection("OVERVIEW") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-semibold text-brand-orange">
                01. Opening Challenge &amp; AI Shifts
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                The Reality of AI and Changing Skill Demands
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                <strong className="text-slate-900">{speakerName}</strong> opened Session 2 by confronting the rapid pace of technological evolution in 2026: <em>“Imagine waking up and discovering that 70 percent of the things you currently know how to do can be done by AI—would anyone still be willing to pay you?”</em>
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
                Degrees, certificates, and years of experience are valuable foundations, but they are no longer sufficient currencies of relevance. Competence, proof of work, and the ability to adapt quickly to emerging tools determine who thrives and who gets left behind.
              </p>
            </div>

            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <h4 className="text-sm font-bold text-brand-blue">
                  The Danger of Nonchalance
                </h4>
              </div>
              <p className="font-display text-base sm:text-lg italic font-semibold text-brand-blue leading-snug">
                “Your biggest threat is not AI itself, but a peer who is actively mastering AI.”
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                A nonchalant attitude (assuming technological shifts are temporary noise) is the fastest path to obsolescence—mirroring legacy brands like Nokia that delayed adaptation. Stay teachable, curious, and execution-driven.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 02: THE 4 PILLARS OF HUMAN RELEVANCE */}
      {showSection("RELEVANCE") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-slate-200 pb-6">
            <div className="lg:col-span-6 space-y-2.5">
              <div className="text-xs font-semibold text-brand-orange">
                02. Core Framework
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                The {pillars.length} Pillars of Human Relevance in 2026
              </h3>
            </div>
            <div className="lg:col-span-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <p>
                Relevance in an AI-accelerated economy rests on pairing verified skills with decisive execution, continual adaptability, and genuine relational intelligence. Select each pillar below to review the takeaway and concrete step.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              {pillars.map((pillar) => {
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
                    Pillar {activePillar.index} of 0{pillars.length}
                  </span>
                  <h4 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display mt-0.5">
                    {activePillar.name}
                  </h4>
                </div>
                <Shield size={22} className="text-brand-blue/60 shrink-0" />
              </div>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {activePillar.summary}
              </p>

              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5">
                <span className="text-xs font-bold text-brand-blue block">
                  Practical Action Step
                </span>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {activePillar.actionPoint}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 03: PRICING STRATEGIES & CLIENT RETENTION */}
      {showSection("PILLARS") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-6">
            <div>
              <div className="text-xs font-semibold text-brand-orange">
                03. Value Positioning &amp; Client Retention
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display mt-1">
                Pricing Strategies &amp; Multi-Skilled Positioning
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              How to benchmark worth, build proof, and retain loyal clients
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pricingTips.map((tip, idx) => (
              <div
                key={idx}
                className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5"
              >
                <span className="text-xs font-mono font-bold text-brand-orange tabular-nums block">
                  Strategy 0{idx + 1}
                </span>
                <h4 className="text-base font-extrabold text-brand-blue font-display">
                  {tip.title}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {tip.description}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4">
              <h4 className="text-base font-extrabold text-brand-blue font-display">
                Client Retention Principle
              </h4>
            </div>
            <div className="lg:col-span-8">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                People will forget how polished your presentation looked or what you wore, but they will never forget how you made them feel. Express genuine gratitude and warmth when clients trust your work—even on smaller engagements—to transform one-off buyers into lifelong advocates.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTER 04: Q&A HIGHLIGHTS & ACTION CHECKLIST */}
      {showSection("QANDA") && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Q&A Highlights */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="border-b border-slate-200 pb-4 space-y-1">
              <span className="text-xs font-semibold text-brand-orange block">
                04. Interactive Segment
              </span>
              <h3 className="text-xl font-extrabold text-brand-blue font-display">
                Key Q&amp;A Insights &amp; Mentorship
              </h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Practical answers on positioning multiple skills, fair pricing, and overcoming perfectionism.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {qAndA.map((qa, index) => (
                <div key={index} className="py-4 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <MessageSquare size={15} className="text-brand-orange shrink-0 mt-1" />
                    <h4 className="text-sm font-bold text-brand-blue leading-snug">
                      {qa.question}
                    </h4>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-6">
                    {qa.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Action Checklist */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="border-b border-slate-200 pb-4 space-y-1">
              <span className="text-xs font-semibold text-brand-orange block">
                Personal Action Plan
              </span>
              <h3 className="text-xl font-extrabold text-brand-blue font-display">
                Session 2 Takeaway Checklist
              </h3>
              <p className="text-xs text-slate-500">
                Check off each action step as you apply insights from Miss Precious Okanume&apos;s session.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {takeaways.map((text, idx) => {
                const isChecked = checkedTakeaways.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleTakeaway(idx)}
                    className="w-full py-3 text-left flex items-start gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer rounded-lg px-2"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white border-slate-300 text-transparent"
                      }`}
                    >
                      <Check size={12} />
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-medium leading-snug ${
                        isChecked ? "text-slate-500 line-through" : "text-slate-800"
                      }`}
                    >
                      {text}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col gap-2.5">
              <a
                href={whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle size={15} />
                <span>Discuss Takeaways on WhatsApp</span>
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
      <div id="g3-session-2-summary" className="scroll-mt-24">
        {content}
      </div>
    );
  }

  return (
    <section
      id="g3-session-2-summary"
      className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200/80 scroll-mt-24 text-left"
    >
      <PageContainer>{content}</PageContainer>
    </section>
  );
};

export default G3SessionTwoSummary;
