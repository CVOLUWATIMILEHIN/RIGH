/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Play, Video, ExternalLink, MessageCircle } from "lucide-react";

interface G3SessionVideoPlayerProps {
  videoUrl?: string;
  videoTitle?: string;
  sessionLabel: string;
  speakerName: string;
  dateLabel: string;
  whatsappGroupUrl: string;
}

type ParsedVideoSource =
  | { kind: "iframe"; embedUrl: string; originalUrl: string; provider: string }
  | { kind: "native"; srcUrl: string; originalUrl: string; provider: string }
  | { kind: "external"; originalUrl: string; provider: string }
  | { kind: "none" };

function parseVideoUrl(raw?: string): ParsedVideoSource {
  const url = (raw || "").trim();
  if (!url) return { kind: "none" };

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    // YouTube
    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      let videoId = "";
      if (host.includes("youtu.be")) {
        videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.replace("/shorts/", "").split("/")[0];
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.replace("/embed/", "").split("/")[0];
      } else {
        videoId = parsed.searchParams.get("v") || "";
      }
      if (videoId) {
        return {
          kind: "iframe",
          embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
          originalUrl: url,
          provider: "YouTube"
        };
      }
    }

    // Vimeo
    if (host.includes("vimeo.com")) {
      const segments = parsed.pathname.split("/").filter(Boolean);
      const id = segments[segments.length - 1];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: "iframe",
          embedUrl: `https://player.vimeo.com/video/${id}`,
          originalUrl: url,
          provider: "Vimeo"
        };
      }
    }

    // Google Drive
    if (host.includes("drive.google.com")) {
      const match = url.match(/\/file\/d\/([^/]+)/i) || url.match(/[?&]id=([^&]+)/i);
      if (match?.[1]) {
        return {
          kind: "iframe",
          embedUrl: `https://drive.google.com/file/d/${match[1]}/preview`,
          originalUrl: url,
          provider: "Google Drive"
        };
      }
    }

    // Direct video file
    if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(parsed.pathname)) {
      return {
        kind: "native",
        srcUrl: url,
        originalUrl: url,
        provider: "Video Replay"
      };
    }

    return {
      kind: "external",
      originalUrl: url,
      provider: "External Replay"
    };
  } catch {
    return { kind: "none" };
  }
}

export const G3SessionVideoPlayer: React.FC<G3SessionVideoPlayerProps> = ({
  videoUrl,
  videoTitle,
  sessionLabel,
  speakerName,
  dateLabel,
  whatsappGroupUrl
}) => {
  const source = parseVideoUrl(videoUrl);
  const resolvedTitle = videoTitle?.trim() || `${sessionLabel} Recording`;

  if (source.kind === "iframe" || source.kind === "native") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 font-medium">
              <span className="font-semibold text-brand-orange">{sessionLabel} Video</span>
              <span aria-hidden="true">·</span>
              <span>{source.provider}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{dateLabel}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-brand-blue font-display mt-0.5 truncate">
              {resolvedTitle}
            </h3>
          </div>

          <a
            href={source.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-white hover:bg-slate-100 text-brand-blue border border-slate-300 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Open Video</span>
            <ExternalLink size={13} />
          </a>
        </div>

        <div className="relative aspect-video w-full bg-slate-950">
          {source.kind === "iframe" ? (
            <iframe
              src={source.embedUrl}
              title={resolvedTitle}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <video
              src={source.srcUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain bg-black"
            />
          )}
        </div>
      </div>
    );
  }

  if (source.kind === "external") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-blue text-white flex items-center justify-center shrink-0">
            <Play size={20} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 font-medium">
              <span className="font-semibold text-brand-orange">{sessionLabel} Video</span>
              <span aria-hidden="true">·</span>
              <span>{speakerName}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-brand-blue font-display">
              {resolvedTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Watch the complete recorded conversation and revisit key moments from this session.
            </p>
          </div>
        </div>

        <a
          href={source.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Video size={14} />
          <span>Watch Session Video</span>
          <ExternalLink size={13} />
        </a>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-brand-blue flex items-center justify-center shrink-0">
          <Video size={20} />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 font-medium">
            <span className="font-semibold text-brand-orange">{sessionLabel} Video</span>
            <span aria-hidden="true">·</span>
            <span>{speakerName}</span>
            <span aria-hidden="true">·</span>
            <span>{dateLabel}</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-brand-blue font-display">
            {resolvedTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            The replay video and audio nuggets for {sessionLabel} are shared inside the official G3 WhatsApp community chat, and direct video embeds appear here once linked in the Admin Dashboard.
          </p>
        </div>
      </div>

      <a
        href={whatsappGroupUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 py-2.5 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
      >
        <MessageCircle size={14} />
        <span>Watch Replay in WhatsApp</span>
      </a>
    </div>
  );
};

export default G3SessionVideoPlayer;
