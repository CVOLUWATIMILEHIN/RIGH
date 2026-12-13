/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { G3SessionRecord } from "../lib/db";
import { G3SessionVideoPlayer } from "./G3SessionVideoPlayer";
import {
  Check,
  Copy,
  MessageCircle,
  ArrowRight,
  Compass,
  BookOpen,
  Users,
  Target,
  Shield,
  MessageSquare,
  Share2
} from "lucide-react";

type DynamicFilter = "ALL" | "OVERVIEW" | "PILLARS" | "TIPS" | "QANDA";

interface G3SessionDynamicViewProps {
  session: G3SessionRecord;
  whatsappGroupUrl: string;
  onJumpToRegister: () => void;
}

const ICONS = [Compass, BookOpen, Target, Users];

export const G3SessionDynamicView: React.FC<G3SessionDynamicViewProps> = ({
  session,
  whatsappGroupUrl,
  onJumpToRegister
}) => {
  const [sectionFilter, setSectionFilter] = useState<DynamicFilter>("ALL");
  const [activePillarIndex, setActivePillarIndex] = useState<string>(
    session.pillars?.[0]?.index || "01"
  );
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [checkedTakeaways, setCheckedTakeaways] = useState<number[]>([]);

  const pillars = session.pillars || [];
  const tips = session.pricingTips || [];
  const qAndA = session.qAndA || [];
  const takeaways = session.takeaways || [];

  const activePillar =
    pillars.find((p) => p.index === activePillarIndex) || pillars[0];

  const handleCopyRegistrationLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(`${window.location.origin}/g3#g3-register`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const toggleTakeaway = (idx: number) => {
    setCheckedTakeaways((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const showSection = (key: Exclude<DynamicFilter, "ALL">) =>
    sectionFilter === "ALL" || sectionFilter === key;

  return (
    <div id={`g3-${session.id}-summary`} className="space-y-8 text-left scroll-mt-24">
      {/* Editorial Masthead */}
      <div className="border-b border-slate-200 pb-8 space-y-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500">
          <span className="font-semibold text-brand-orange">{session.weekNumber} Recap</span>
          <span aria-hidden="true">·</span>
          <span>{session.dateLabel}</span>
          <span aria-hidden="true">·</span>
          <span>G3 Summit 3.0 — Right-Minds Africa Hub</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight leading-tight text-balance">
              {session.sessionTitle}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
              {session.overview}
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

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-t border-slate-200/80 text-xs">
          <div>
            <dt className="text-slate-400 font-medium">Host &amp; Moderator</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              {session.moderatorName || "Right-Minds Africa Hub Team"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Speaker</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              {session.speakerName}
              {session.speakerRole ? ` · ${session.speakerRole}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Session Focus</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              {pillars.length > 0 ? `${pillars.length} Key Pillars` : session.weekNumber}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Core Series Pillars</dt>
            <dd className="text-slate-900 font-semibold mt-0.5">
              God · Growth · Goals
            </dd>
          </div>
        </dl>
      </div>

      {/* Per-Session Video Player */}
      <G3SessionVideoPlayer
        videoUrl={session.videoUrl}
        videoTitle={session.videoTitle || `${session.weekNumber} — ${session.sessionTitle}`}
        sessionLabel={session.weekNumber}
        speakerName={session.speakerName}
        dateLabel={session.dateLabel}
        whatsappGroupUrl={whatsappGroupUrl}
      />

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setSectionFilter("ALL")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sectionFilter === "ALL" ? "bg-white text-brand-blue shadow-xs" : "text-slate-600 hover:text-brand-blue"
            }`}
          >
            Full Session Summary
          </button>
          <button
            type="button"
            onClick={() => setSectionFilter("OVERVIEW")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sectionFilter === "OVERVIEW" ? "bg-white text-brand-blue shadow-xs" : "text-slate-600 hover:text-brand-blue"
            }`}
          >
            01. Overview
          </button>
          {pillars.length > 0 && (
            <button
              type="button"
              onClick={() => setSectionFilter("PILLARS")}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionFilter === "PILLARS" ? "bg-white text-brand-blue shadow-xs" : "text-slate-600 hover:text-brand-blue"
              }`}
            >
              02. Core Pillars ({pillars.length})
            </button>
          )}
          {tips.length > 0 && (
            <button
              type="button"
              onClick={() => setSectionFilter("TIPS")}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionFilter === "TIPS" ? "bg-white text-brand-blue shadow-xs" : "text-slate-600 hover:text-brand-blue"
              }`}
            >
              03. Key Strategies
            </button>
          )}
          {(qAndA.length > 0 || takeaways.length > 0) && (
            <button
              type="button"
              onClick={() => setSectionFilter("QANDA")}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionFilter === "QANDA" ? "bg-white text-brand-blue shadow-xs" : "text-slate-600 hover:text-brand-blue"
              }`}
            >
              04. Q&amp;A &amp; Takeaways
            </button>
          )}
        </div>

        {takeaways.length > 0 && (
          <span className="text-xs text-slate-500 font-medium tabular-nums">
            {checkedTakeaways.length}/{takeaways.length} takeaways completed
          </span>
        )}
      </div>

      {/* Overview */}
      {showSection("OVERVIEW") && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="text-xs font-semibold text-brand-orange">01. Session Overview &amp; Focus</div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
            {session.sessionTitle}
          </h3>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line max-w-prose">
            {session.overview}
          </p>
        </div>
      )}

      {/* Pillars */}
      {showSection("PILLARS") && pillars.length > 0 && activePillar && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-5">
            <div className="text-xs font-semibold text-brand-orange">02. Key Conversation Pillars</div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display mt-1">
              Core Principles &amp; Actionable Applications
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              {pillars.map((pillar, idx) => {
                const IconComp = ICONS[idx % ICONS.length];
                const isSelected = activePillar.index === pillar.index;
                return (
                  <button
                    key={`${pillar.index}-${idx}`}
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
                    Pillar {activePillar.index}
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

              {activePillar.actionPoint && (
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5">
                  <span className="text-xs font-bold text-brand-blue block">
                    Practical Action Step
                  </span>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {activePillar.actionPoint}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Key Strategies / Tips */}
      {showSection("TIPS") && tips.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-5">
            <div className="text-xs font-semibold text-brand-orange">03. Practical Frameworks</div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display mt-1">
              Key Strategies &amp; Takeaways
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tips.map((tip, idx) => (
              <div key={idx} className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                <span className="text-xs font-mono font-bold text-brand-orange tabular-nums block">
                  Insight 0{idx + 1}
                </span>
                <h4 className="text-base font-extrabold text-brand-blue font-display">{tip.title}</h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Q&A + Takeaways */}
      {showSection("QANDA") && (qAndA.length > 0 || takeaways.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {qAndA.length > 0 && (
            <div className={`${takeaways.length > 0 ? "lg:col-span-7" : "lg:col-span-12"} bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5`}>
              <div className="border-b border-slate-200 pb-4 space-y-1">
                <span className="text-xs font-semibold text-brand-orange block">
                  04. Interactive Segment
                </span>
                <h3 className="text-xl font-extrabold text-brand-blue font-display">
                  Q&amp;A Highlights
                </h3>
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
          )}

          {takeaways.length > 0 && (
            <div className={`${qAndA.length > 0 ? "lg:col-span-5" : "lg:col-span-12"} bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6`}>
              <div className="border-b border-slate-200 pb-4 space-y-1">
                <span className="text-xs font-semibold text-brand-orange block">
                  Personal Action Plan
                </span>
                <h3 className="text-xl font-extrabold text-brand-blue font-display">
                  {session.weekNumber} Takeaway Checklist
                </h3>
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
                  <span>Share Reflection on WhatsApp</span>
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
          )}
        </div>
      )}
    </div>
  );
};

export default G3SessionDynamicView;
