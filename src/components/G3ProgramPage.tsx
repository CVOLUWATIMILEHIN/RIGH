/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PageContainer } from "./PageContainer";
import { G3SessionOneSummary } from "./G3SessionOneSummary";
import { G3SessionTwoSummary } from "./G3SessionTwoSummary";
import { G3SessionDynamicView } from "./G3SessionDynamicView";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Heart,
  Target,
  TrendingUp,
  CheckCircle2,
  Award,
  Users,
  BookOpen,
  Compass,
  Sparkles,
  Brain,
  Layers,
  Mic,
  MessageSquare,
  ExternalLink,
  Loader2,
  HelpCircle,
  Mail,
  MessageCircle,
  Copy,
  Check,
  AlertCircle,
  Download,
  ZoomIn,
  Phone,
  Globe,
  Facebook,
  Linkedin,
  Instagram,
  X,
  Video,
  Radio,
  ShieldCheck
} from "lucide-react";
import {
  saveRegistration,
  G3MeetConfig,
  DEFAULT_G3_MEET_CONFIG,
  getG3MeetConfig,
  normalizeGoogleMeetUrl,
  getG3Sessions,
  DEFAULT_G3_SESSIONS,
  G3SessionRecord
} from "../lib/db";
import { getSafeErrorMessage } from "../lib/errorMask";
import speakerPreciousFlyer from "../assets/images/g3_speaker_precious_okanume.png";
import speakerSamuelFlyer from "../assets/images/g3_speaker_samuel_arise.png";
import speakerVictoryFlyer from "../assets/images/g3_speaker_victory_onwuka.png";

const G3_FLYER_IMAGE = "/assets/aistudio/RMA_G3A_aa832557.png";

interface G3SpeakerProfile {
  id: string;
  name: string;
  role: string;
  sessionLabel: string;
  dateLabel: string;
  flyerImage: string;
  downloadName: string;
  bio: string[];
  highlights: string[];
}

const G3_WEEK1_SPEAKERS: G3SpeakerProfile[] = [
  {
    id: "precious-okanume",
    name: "Precious Okanume",
    role: "Social Media Strategist, Digital Product Creator & Founder, Pregitals Global Ltd",
    sessionLabel: "Week 01 Speaker • Opening Session",
    dateLabel: "Sat. 5th Dec. 2026 • Starts 8:00 PM",
    flyerImage: speakerPreciousFlyer,
    downloadName: "G3_Summit_2026_Speaker_Flyer_Precious_Okanume.png",
    bio: [
      "Precious Okanume is a social media strategist, digital product creator and founder of Pregitals Global Ltd, a Nigerian social media and digital marketing agency serving clients across Africa, the UK and beyond.",
      "She grew a coach's account from 70 followers to over 1,000 with 5M+ impressions in 90 days, and ran the campaign that sold out an international author's printed book. Her SMM Blueprint made over ₦500,000 in 24 hours, and her templates have reached 300+ buyers.",
      "A published author, spoken word artist, public speaker and OAU law student, she brings storytelling, persuasion and sharp thinking to every brand."
    ],
    highlights: ["Founder, Pregitals Global Ltd", "5M+ Impressions in 90 Days", "Published Author & Speaker"]
  },
  {
    id: "samuel-arise",
    name: "Samuel Arise",
    role: "Civic Technologist, AI Systems Engineer & CEO, Techeet Digital Solutions",
    sessionLabel: "Week 01 Speaker • Opening Session",
    dateLabel: "Sat. 5th Dec. 2026 • Starts 8:00 PM",
    flyerImage: speakerSamuelFlyer,
    downloadName: "G3_Summit_2026_Speaker_Flyer_Samuel_Arise.png",
    bio: [
      "Samuel Arise is a Civic Technologist, AI Systems Engineer and CEO of Techeet Digital Solutions, a studio building resilient web platforms and AI-powered automations for emerging-market enterprises.",
      "A Computer Science graduate of Landmark University and two-time Creativity & Innovation Award recipient, he specializes in Neuro-Symbolic AI, pairing language models with rule-based systems to eliminate hallucinations. He also holds AI Engineering and Fluency credentials from Anthropic.",
      "He is Programs Manager at Ideation Hub Africa and founder of Creative Minds' Forum and the Samuel Arise Mentorship School, empowering hundreds of young Africans with career strategy and AI mastery."
    ],
    highlights: ["CEO, Techeet Digital Solutions", "Neuro-Symbolic AI Specialist", "Programs Manager, Ideation Hub Africa"]
  },
  {
    id: "victory-onwuka",
    name: "Victory Onwuka",
    role: "Technology Professional, Entrepreneur & Cybersecurity Analyst (IT GRC)",
    sessionLabel: "Week 01 Speaker • Opening Session",
    dateLabel: "Sat. 5th Dec. 2026 • Starts 8:00 PM",
    flyerImage: speakerVictoryFlyer,
    downloadName: "G3_Summit_2026_Speaker_Flyer_Victory_Onwuka.png",
    bio: [
      "Victory Onwuka is a technology professional, entrepreneur and cybersecurity analyst with expertise in Cybersecurity, IT Governance, Risk and Compliance (IT GRC), Information Security and Organisational Resilience.",
      "She is the founder of Veesmile, a personalised call service brand that strengthens human connections, and Vee Data Services, a digital enterprise established in August 2020 that empowers people with opportunities in the digital economy.",
      "Passionate about youth development, financial intelligence and digital skills, she believes backgrounds should never limit possibilities."
    ],
    highlights: ["Cybersecurity & IT GRC Analyst", "Founder, Veesmile & Vee Data Services", "Youth & Digital Skills Advocate"]
  }
];
const G3_GOOGLE_FORM_DIRECT_URL = "https://forms.gle/7h9muLz6rLnB2spV7";
const G3_GOOGLE_FORM_EMBED_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSdE1ggFc9mNCRqHb9odQnIdJLaLNs_ZoomB66JOBWFH5yOSSg/viewform?embedded=true";
const G3_WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/Edz8GULjFbXEbT9e1K3Gfk?s=cl&p=a&mlu=4&ilr=4&iam=2";

const G3_ROLE_OPTIONS = [
  "Graphic Designer",
  "Video Editor",
  "Content Creator",
  "Social Media Manager",
  "Writer / Copywriter",
  "Programme Coordinator",
  "WhatsApp Community Manager",
  "Community Engagement Intern",
  "Research and Documentation Intern",
  "Public Speaker / Event Host",
  "Event Moderator",
  "Event Support Intern",
  "Student / Undergraduate",
  "NYSC Corps Member",
  "Young Professional",
  "Entrepreneur / Founder",
  "Other / General Participant"
];

interface G3ProgramPageProps {
  onBack: () => void;
  onOpenJoin: (profile?: string) => void;
}

export default function G3ProgramPage({ onBack, onOpenJoin }: G3ProgramPageProps) {
  const [selectedWeekFilter, setSelectedWeekFilter] = useState<string>("ALL");
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const iframeLoadCount = useRef(0);
  const [googleFormSubmitted, setGoogleFormSubmitted] = useState<boolean>(false);
  const [showPostSubmitModal, setShowPostSubmitModal] = useState<boolean>(false);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState<boolean>(false);
  const [g3MeetConfig, setG3MeetConfig] = useState<G3MeetConfig>(DEFAULT_G3_MEET_CONFIG);
  const [copiedMeetLink, setCopiedMeetLink] = useState<boolean>(false);
  const [activeFlyerModal, setActiveFlyerModal] = useState<{
    src: string;
    title: string;
    subtitle: string;
    downloadName: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const syncMeetConfig = async () => {
      try {
        const cfg = await getG3MeetConfig();
        if (active) setG3MeetConfig(cfg);
      } catch {}
    };
    syncMeetConfig();
    window.addEventListener("rma_g3_meet_updated", syncMeetConfig);
    window.addEventListener("storage", syncMeetConfig);
    return () => {
      active = false;
      window.removeEventListener("rma_g3_meet_updated", syncMeetConfig);
      window.removeEventListener("storage", syncMeetConfig);
    };
  }, []);

  const [g3Sessions, setG3Sessions] = useState<G3SessionRecord[]>(DEFAULT_G3_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("rma_g3_active_session");
      if (stored) {
        sessionStorage.removeItem("rma_g3_active_session");
        return stored;
      }
      if (window.location.hash === "#g3-session-1-summary") return "session-1";
      if (window.location.hash === "#g3-session-2-summary") return "session-2";
    }
    return "session-2";
  });

  useEffect(() => {
    let active = true;
    const syncSessions = async () => {
      try {
        const list = await getG3Sessions();
        if (active && list.length > 0) setG3Sessions(list);
      } catch {}
    };
    syncSessions();
    window.addEventListener("rma_g3_sessions_updated", syncSessions);
    window.addEventListener("storage", syncSessions);
    return () => {
      active = false;
      window.removeEventListener("rma_g3_sessions_updated", syncSessions);
      window.removeEventListener("storage", syncSessions);
    };
  }, []);

  useEffect(() => {
    const syncFromNavigation = () => {
      const stored = sessionStorage.getItem("rma_g3_active_session");
      if (stored) {
        sessionStorage.removeItem("rma_g3_active_session");
        setActiveSessionId(stored);
      } else if (window.location.hash === "#g3-session-1-summary") {
        setActiveSessionId("session-1");
      } else if (window.location.hash === "#g3-session-2-summary") {
        setActiveSessionId("session-2");
      }
    };
    const handleCustomSelect = (ev: Event) => {
      const detail = (ev as CustomEvent<{ sessionId?: string }>).detail;
      if (detail?.sessionId) {
        setActiveSessionId(detail.sessionId);
      }
    };
    window.addEventListener("hashchange", syncFromNavigation);
    window.addEventListener("rma_g3_select_session", handleCustomSelect);
    return () => {
      window.removeEventListener("hashchange", syncFromNavigation);
      window.removeEventListener("rma_g3_select_session", handleCustomSelect);
    };
  }, []);

  const visibleSessions = g3Sessions.filter((s) => s.isVisible !== false);
  const currentActiveSession =
    visibleSessions.find((s) => s.id === activeSessionId) ||
    visibleSessions[visibleSessions.length - 1] ||
    DEFAULT_G3_SESSIONS[1];

  const jumpToSessionSummary = (sessionId: string) => {
    setActiveSessionId(sessionId);
    const el = document.getElementById("g3-session-summaries");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activeMeetUrl = normalizeGoogleMeetUrl(g3MeetConfig.meetUrl || "");
  const activeMeetCode = activeMeetUrl.match(/meet\.google\.com\/([a-z0-9-]+)/i)?.[1] || "";

  const openMainFlyerModal = () =>
    setActiveFlyerModal({
      src: G3_FLYER_IMAGE,
      title: "Anticipate G3 Summit 2026/2027 — Official Flyer",
      subtitle: "Right-Minds Africa Hub • God. Growth. Goal.",
      downloadName: "RMA_G3_Summit_2026_2027_Official_Flyer.png"
    });

  const openSpeakerFlyerModal = (speaker: G3SpeakerProfile) =>
    setActiveFlyerModal({
      src: speaker.flyerImage,
      title: `${speaker.name} — G3 Summit 2026 Speaker Flyer`,
      subtitle: `${speaker.dateLabel} • G3 Summit 2026: The Relevance Question`,
      downloadName: speaker.downloadName
    });

  // Quick Confirmation Email & WhatsApp Dispatch state
  const [gfName, setGfName] = useState<string>("");
  const [gfEmail, setGfEmail] = useState<string>("");
  const [gfPhone, setGfPhone] = useState<string>("");
  const [gfRole, setGfRole] = useState<string>("Graphic Designer");
  const [gfSending, setGfSending] = useState<boolean>(false);
  const [gfError, setGfError] = useState<string | null>(null);
  const [gfSuccess, setGfSuccess] = useState<{
    id: string;
    fullName: string;
    email: string;
    role: string;
  } | null>(null);

  const handleCopyWhatsappLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(G3_WHATSAPP_GROUP_URL);
      setCopiedWhatsapp(true);
      setTimeout(() => setCopiedWhatsapp(false), 2500);
    }
  };

  const handleCopyMeetLink = () => {
    if (typeof window !== "undefined" && activeMeetUrl) {
      navigator.clipboard.writeText(activeMeetUrl);
      setCopiedMeetLink(true);
      setTimeout(() => setCopiedMeetLink(false), 2500);
    }
  };

  const handleGoogleFormQuickConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setGfError(null);
    if (!gfName.trim()) {
      setGfError("Please enter your Full Name.");
      return;
    }
    if (!gfEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gfEmail.trim())) {
      setGfError("Please enter a valid Email Address to receive your confirmation mail and WhatsApp link.");
      return;
    }

    setGfSending(true);
    try {
      const reg = await saveRegistration({
        fullName: gfName.trim(),
        email: gfEmail.trim(),
        phone: gfPhone.trim() || "Provided via Google Form",
        location: "Nigeria",
        profileType: "student",
        programType: "g3",
        programName: "G3 Summit 2026/2027 — The Relevance Question",
        department: gfRole,
        primaryRole: gfRole,
        contactMethod: "WhatsApp",
        whatsappLink: G3_WHATSAPP_GROUP_URL,
        notes: `[G3 Summit 2026/2027 Registration] Role/Category: ${gfRole}`
      });

      setGfSuccess({
        id: reg?.referenceNumber || reg?.id || `G3-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: gfName.trim(),
        email: gfEmail.trim(),
        role: gfRole
      });
    } catch (err: any) {
      setGfError(getSafeErrorMessage(err, "Failed to send confirmation email. Please try again."));
    } finally {
      setGfSending(false);
    }
  };

  const dimensions = [
    {
      number: "01",
      title: "God",
      subtitle: "Spiritual Foundation, Values & Purpose",
      icon: Heart,
      description:
        "Our relationship with God, spiritual foundation, core moral values, and divine purpose—anchoring who we are before what we pursue.",
      points: [
        "Relationship with God & spiritual grounding",
        "Unshakeable values & moral conviction",
        "Clarifying purpose and God-given identity"
      ]
    },
    {
      number: "02",
      title: "Growth",
      subtitle: "Personal Development & Capacity Building",
      icon: TrendingUp,
      description:
        "Personal development, capacity building, continuous learning, and intentional self-improvement to become valuable and capable individuals in an evolving world.",
      points: [
        "Skills acquisition & human capital development",
        "Adaptability, innovation & critical thinking",
        "Developing our God-given abilities & competence"
      ]
    },
    {
      number: "03",
      title: "Goals",
      subtitle: "Intentional Living, Execution & Accountability",
      icon: Target,
      description:
        "Intentional living, practical direction, disciplined execution, and accountability systems that translate reflections and aspirations into measurable results.",
      points: [
        "Clear vision & practical direction for 2027",
        "Actionable systems for consistency & discipline",
        "Accountability & measuring real progress"
      ]
    }
  ];

  const weeklyTopics = [
    {
      id: "WEEK 1",
      weekNumber: "Week 01",
      date: "Saturday, December 5, 2026",
      time: "Every Saturday in December • Live Session",
      title: "THE RELEVANCE OF IDENTITY, SELF-AWARENESS AND PERSONAL RESPONSIBILITY",
      dimensionsTag: "God • Growth • Goals",
      description:
        "This conversation will explore the importance of understanding who we are, recognising our identity, taking responsibility for our development and becoming intentional about the people we are growing into.",
      keyAreas: [
        "Identity and self-discovery.",
        "Self-awareness and personal assessment.",
        "Understanding our gifts, strengths and weaknesses.",
        "Personal responsibility and intentional development."
      ]
    },
    {
      id: "WEEK 2",
      weekNumber: "Week 02",
      date: "Saturday, December 12, 2026",
      time: "Every Saturday in December • Live Session",
      title: "THE RELEVANCE OF SKILLS, CAPACITY, VALUE CREATION AND CONTINUOUS LEARNING",
      dimensionsTag: "God • Growth • Goals",
      description:
        "This conversation will examine the importance of developing ourselves to become valuable and capable individuals. It will explore the need to continuously learn, acquire relevant skills and build the capacity to create value in our different fields and communities.",
      keyAreas: [
        "Skills acquisition and competence.",
        "Human capital development.",
        "Value creation and problem-solving.",
        "Continuous learning and personal improvement.",
        "Developing our God-given abilities."
      ]
    },
    {
      id: "WEEK 3",
      weekNumber: "Week 03",
      date: "Saturday, December 19, 2026",
      time: "Every Saturday in December • Live Session",
      title: "THE RELEVANCE OF ADAPTABILITY, INNOVATION AND NAVIGATING A CHANGING WORLD",
      dimensionsTag: "God • Growth • Goals",
      description:
        "As the world continues to evolve, individuals must develop the ability to adapt, innovate and respond effectively to emerging realities. This conversation will examine how we can remain relevant in a world characterised by technological advancement, changing opportunities and evolving expectations.",
      keyAreas: [
        "Adaptability and navigating change.",
        "Innovation and critical thinking.",
        "Technology, AI and the future of work.",
        "Identifying and responding to emerging opportunities.",
        "Maintaining our values while embracing change."
      ]
    },
    {
      id: "WEEK 4",
      weekNumber: "Week 04",
      date: "Saturday, December 26, 2026",
      time: "Every Saturday in December • Live Session",
      title: "THE RELEVANCE OF RELATIONSHIPS, ENVIRONMENT, CHOICES AND PERSONAL INFLUENCE",
      dimensionsTag: "God • Growth • Goals",
      description:
        "Our relationships, environments and everyday choices play significant roles in shaping our lives and influencing our development. This conversation will explore the importance of being intentional about the people we associate with, the environments we inhabit and the influences we permit in our lives.",
      keyAreas: [
        "The influence of relationships and associations.",
        "The role of environment in personal development.",
        "Decision-making and personal choices.",
        "Mentorship, networking and meaningful connections.",
        "Becoming intentional about our influences."
      ]
    },
    {
      id: "WEEK 5",
      weekNumber: "Week 05 (Grand Finale)",
      date: "Saturday, January 2, 2027",
      time: "First Saturday of January • Two Special Sessions",
      title: "THE RELEVANCE OF INTENTIONAL LIVING, VISION, EXECUTION AND ACCOUNTABILITY",
      dimensionsTag: "God • Growth • Goals",
      description:
        "The final conversation will bring the entire series together by examining the importance of living intentionally and translating our aspirations into practical action. It will focus on moving beyond intentions and developing the discipline, systems and accountability required to achieve meaningful results.",
      keyAreas: [
        "Purpose, vision and direction.",
        "Intentional living and prioritisation.",
        "Goal-setting and execution.",
        "Discipline and consistency.",
        "Accountability and measuring progress."
      ]
    }
  ];

  const specialSessions = [
    {
      sessionBadge: "SESSION ONE • SATURDAY, JANUARY 2, 2027",
      title: "THE MIND BEHIND THE GOALS",
      subtitle: "Understanding the mental and emotional capacity required to pursue our aspirations.",
      speakerNote:
        "Handled by a Mental Health Advocate or Qualified Mental Health Professional.",
      icon: Brain,
      keyAreas: [
        "Understanding mental health and emotional well-being.",
        "Mental preparedness for new responsibilities and expectations.",
        "Managing pressure, uncertainty and self-doubt.",
        "Emotional resilience and healthy coping mechanisms.",
        "Building a healthy relationship with our ambitions and aspirations."
      ]
    },
    {
      sessionBadge: "SESSION TWO • SATURDAY, JANUARY 2, 2027",
      title: "FROM VISION TO EXECUTION",
      subtitle: "Turning intentions into measurable results.",
      speakerNote:
        "The closing conversation of the series focused on helping participants translate their reflections and aspirations into practical goals for 2027.",
      icon: Target,
      keyAreas: [
        "Developing a clear vision for the year.",
        "Setting meaningful and measurable goals.",
        "Breaking goals into actionable steps.",
        "Building systems for consistency and execution.",
        "Accountability and tracking progress."
      ]
    }
  ];

  const expectedOutcomes = [
    "A better understanding of their identity and personal responsibility.",
    "Greater awareness of the skills and capacities they need to develop.",
    "A stronger ability to navigate change and emerging opportunities.",
    "More intentionality about their relationships, environments and choices.",
    "A clearer vision and practical direction for 2027.",
    "A better understanding of the importance of mental and emotional well-being."
  ];

  const filteredWeeks =
    selectedWeekFilter === "ALL"
      ? weeklyTopics
      : weeklyTopics.filter((w) => w.id === selectedWeekFilter);

  const scrollToRegister = () => {
    const el = document.getElementById("g3-register");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToLiveRoom = () => {
    const el = document.getElementById("g3-live-room");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      scrollToRegister();
    }
  };

  return (
    <div className="bg-white min-h-screen text-slate-900 font-sans pt-24 pb-20">
      {/* 1. HERO SECTION */}
      <section className="bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-200/80 py-12 sm:py-16">
        <PageContainer>
          <div className="mb-6">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-brand-blue transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} /> Back to Home
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange text-white text-xs font-black uppercase tracking-widest font-mono">
                  G3 SERIES 2026/2027
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-blue/10 border border-brand-blue/20 text-brand-blue text-xs font-bold uppercase tracking-wider font-mono">
                  G3 — God. Growth. Goals.
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-extrabold text-brand-blue font-display tracking-tight leading-none uppercase">
                  G3 <span className="text-brand-orange">SUMMIT</span>
                </h1>

                <div className="pt-1 space-y-1.5 border-l-4 border-brand-orange pl-4">
                  <p className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-brand-orange font-mono">
                    2026/2027 THEME: THE RELEVANCE QUESTION
                  </p>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-brand-blue font-display tracking-tight leading-snug">
                    The Human Advantage: Who Will You Become in a Changing World?
                  </h2>
                </div>
              </div>

              <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
                <strong className="text-brand-blue font-semibold">G3 Series</strong> is an annual developmental programme organised by <strong className="text-brand-blue font-semibold">Right-Minds Africa Hub</strong>, traditionally held every Saturday in December and the first Saturday of January. The series is designed as a reflective and developmental experience that prepares individuals to enter a new year with the right mindset, a strong spiritual foundation and practical direction.
              </p>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                For the <strong className="text-brand-blue">2026/2027 edition</strong>, we are adopting <em>The Relevance Question: The Human Advantage — Who Will You Become in a Changing World?</em> as our central theme—creating conversations that challenge participants to reflect on who they are, what they bring to the table, how they respond to an evolving world and what they must intentionally become to live meaningful and productive lives.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <motion.button
                  onClick={scrollToRegister}
                  id="g3-hero-register-btn"
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer shadow-md shadow-brand-orange/20"
                >
                  <span>Register for G3 Summit</span>
                  <ArrowRight size={16} />
                </motion.button>
                {g3MeetConfig.enabled && (
                  <button
                    type="button"
                    onClick={scrollToLiveRoom}
                    className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 font-bold text-sm rounded-xl transition-all cursor-pointer border ${
                      g3MeetConfig.status === "live" && activeMeetUrl
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md shadow-emerald-600/20"
                        : "bg-[#0F2942] hover:bg-[#163a5c] text-white border-[#0F2942]"
                    }`}
                  >
                    {g3MeetConfig.status === "live" && activeMeetUrl ? (
                      <>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping" />
                        <span>Live Now — Join Google Meet</span>
                      </>
                    ) : (
                      <>
                        <Video size={16} />
                        <span>Summit Venue (Google Meet)</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => jumpToSessionSummary("session-1")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#0F2942]/5 hover:bg-[#0F2942]/10 text-brand-blue border border-brand-blue/20 font-bold text-sm rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen size={16} />
                  <span>Session 1 Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSessionSummary("session-2")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-brand-blue hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Video size={16} />
                  <span>Session 2 Summary &amp; Video</span>
                </button>
                <a
                  href="#g3-curriculum"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white hover:bg-slate-50 text-brand-blue border border-slate-300 font-bold text-sm rounded-xl transition-all whitespace-nowrap shrink-0"
                >
                  Explore 5-Week Conversations
                </a>
              </div>

              {/* KEY METADATA STRIP */}
              <div className="pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Schedule</span>
                  <span className="text-sm font-bold text-brand-blue mt-0.5 block">Saturdays in Dec & Jan 2</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Edition</span>
                  <span className="text-sm font-bold text-brand-blue mt-0.5 block">2026 / 2027</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Approach</span>
                  <span className="text-sm font-bold text-emerald-700 mt-0.5 block">5 Progressive Weeks</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Organiser</span>
                  <span className="text-sm font-bold text-brand-blue mt-0.5 block">Right-Minds Africa Hub</span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: OFFICIAL FLYER SHOWCASE & OVERARCHING QUESTION */}
            <div className="lg:col-span-5 space-y-5">
              {/* Official G3 Summit Flyer Card */}
              <div className="bg-white border-2 border-brand-orange/30 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4 text-left relative overflow-hidden group">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-orange animate-pulse" />
                    <span className="text-[11px] font-black uppercase tracking-widest text-brand-orange font-mono">
                      Official Summit Flyer
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue text-[10px] font-bold uppercase font-mono">
                    2026/2027 Edition
                  </span>
                </div>

                {/* Flyer Image with interactive zoom trigger */}
                <div
                  onClick={openMainFlyerModal}
                  className="relative rounded-xl overflow-hidden cursor-pointer border border-slate-200 shadow-sm bg-slate-900 group/img aspect-square max-h-[380px] sm:max-h-[420px] flex items-center justify-center"
                >
                  <img
                    src={G3_FLYER_IMAGE}
                    alt="Right-Minds Africa Hub Anticipate G3 Summit 2026/2027 Official Flyer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity flex items-end justify-between p-4 text-white">
                    <span className="text-xs font-bold inline-flex items-center gap-1.5 bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20">
                      <ZoomIn size={14} /> Click to View Full Flyer
                    </span>
                    <a
                      href={G3_FLYER_IMAGE}
                      download="RMA_G3_Summit_2026_2027_Official_Flyer.png"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-bold inline-flex items-center gap-1.5 bg-brand-orange hover:bg-orange-600 px-3 py-1.5 rounded-lg text-white shadow-sm transition-colors"
                    >
                      <Download size={14} /> Download
                    </a>
                  </div>
                </div>

                {/* Key Info Pill from Flyer */}
                <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between text-xs font-bold text-slate-800 gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href="tel:+2348039809016"
                        className="flex items-center gap-1 text-brand-blue hover:text-brand-orange transition-colors"
                      >
                        <Phone size={13} className="text-brand-orange" /> +234 803 980 9016
                      </a>
                      <span className="text-slate-300">|</span>
                      <a
                        href="tel:+2347010943003"
                        className="flex items-center gap-1 text-brand-blue hover:text-brand-orange transition-colors"
                      >
                        +234 701 094 3003
                      </a>
                    </div>
                    <a
                      href="https://www.facebook.com/RightMAHub"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-600 hover:text-[#1877F2] font-mono text-[11px] inline-flex items-center gap-1 transition-colors"
                      title="Follow RightMinds Africa Hub on Facebook (@RightMAHub)"
                    >
                      <Facebook size={12} className="text-[#1877F2] fill-[#1877F2]" />
                      <span>@RightMAHub</span>
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 text-[11px]">
                    <span className="text-slate-500">For information, partnerships or slots:</span>
                    <button
                      type="button"
                      onClick={openMainFlyerModal}
                      className="text-brand-orange hover:text-orange-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Enlarge Flyer</span>
                      <ZoomIn size={12} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Overarching Question Spotlight Card */}
              <div className="bg-brand-blue text-white rounded-2xl p-6 sm:p-8 space-y-5 shadow-xl relative overflow-hidden text-left">
                <div className="absolute -top-12 -right-12 w-32 h-32 bg-brand-orange/20 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-brand-orange font-mono block">
                      2. The Overarching Question
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-white font-display mt-0.5">
                      The Guiding Inquiry of the Series
                    </h2>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-brand-orange shrink-0">
                    <HelpCircle size={20} />
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  The entire G3 Series 2026/2027 seeks to answer one fundamental question that will guide the conversations throughout all five Saturdays:
                </p>

                <blockquote className="p-4 sm:p-5 rounded-xl bg-white/10 border-l-4 border-brand-orange text-white font-display text-base sm:text-lg font-bold leading-snug italic">
                  “How do I become the person capable of living the life, fulfilling the purpose and achieving the goals I desire in an ever-changing world?”
                </blockquote>

                <div className="pt-2 border-t border-white/15 space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-brand-orange block">
                    Progressive Edition Approach
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Rather than dedicating individual Saturdays to God, Growth, or Goals separately, this edition adopts a <strong className="text-white">progressive approach</strong>: each weekly topic explores <strong className="text-white">God, Growth, and Goals</strong> together within one complete, unified conversation.
                  </p>
                </div>
              </div>

              {/* Quick Programme Structure Summary Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-left shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
                    <Mic size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-orange font-mono block">
                      Speaker Arrangement
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-brand-blue font-display">
                      Unified Weekly Conversations + Dual Finale
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  One central speaker handles each weekly topic across Weeks 1–4, weaving <strong className="text-brand-blue">God, Growth, and Goals</strong> into one cohesive conversation. The final Saturday (<strong className="text-brand-blue">January 2, 2027</strong>) features <strong className="text-brand-blue">two speakers</strong> across two special sessions: Mental Health & Emotional Capacity, and From Vision to Execution.
                </p>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* VIRTUAL SUMMIT VENUE — LIVE ON GOOGLE MEET */}
      {g3MeetConfig.enabled && (
        <section id="g3-live-room" className="py-10 sm:py-12 bg-slate-50/70 border-b border-slate-200/80">
          <PageContainer>
            <div className="bg-gradient-to-br from-[#0F2942] via-[#133857] to-[#103D2E] text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-emerald-400/25 relative overflow-hidden text-left">
              <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-64 h-64 bg-brand-orange/15 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 space-y-6">
                {/* Status Badges */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest font-mono border ${
                        activeMeetUrl && g3MeetConfig.status === "live"
                          ? "bg-emerald-500/25 text-emerald-200 border-emerald-400/50"
                          : activeMeetUrl
                          ? "bg-amber-400/20 text-amber-200 border-amber-400/40"
                          : "bg-white/10 text-slate-200 border-white/20"
                      }`}
                    >
                      {activeMeetUrl && g3MeetConfig.status === "live" ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      ) : (
                        <Radio size={13} />
                      )}
                      <span>
                        {activeMeetUrl && g3MeetConfig.status === "live"
                          ? "LIVE NOW • GOOGLE MEET ROOM OPEN"
                          : activeMeetUrl && g3MeetConfig.status === "standby"
                          ? "STANDBY • VIRTUAL SUMMIT VENUE"
                          : activeMeetUrl
                          ? "VIRTUAL VENUE • GOOGLE MEET LINK READY"
                          : "VIRTUAL VENUE • GOOGLE MEET LINK PUBLISHING SOON"}
                      </span>
                    </span>

                    {activeMeetCode && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono text-slate-200">
                        <span>Meet Code:</span>
                        <strong className="text-white">{activeMeetCode}</strong>
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-emerald-200/80 uppercase tracking-wider">
                    Official Summit Venue • Hosted on Google Meet
                  </span>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                  <div className="lg:col-span-7 space-y-3">
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white leading-snug">
                      {g3MeetConfig.sessionTitle || DEFAULT_G3_MEET_CONFIG.sessionTitle}
                    </h2>
                    <div className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-amber-300">
                      <Calendar size={15} className="shrink-0" />
                      <span>{g3MeetConfig.scheduleLabel || DEFAULT_G3_MEET_CONFIG.scheduleLabel}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                      {g3MeetConfig.instructions || DEFAULT_G3_MEET_CONFIG.instructions}
                    </p>
                  </div>

                  <div className="lg:col-span-5 bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-5 space-y-3.5">
                    {activeMeetUrl ? (
                      <>
                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 font-mono block">
                            Direct Google Meet Access
                          </span>
                          <p className="text-xs text-slate-200 break-all font-mono">
                            {activeMeetUrl}
                          </p>
                        </div>

                        <a
                          href={activeMeetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-3.5 px-5 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-lg inline-flex items-center justify-center gap-2 transition-all"
                        >
                          <Video size={17} />
                          <span>Join Google Meet Session</span>
                          <ExternalLink size={14} />
                        </a>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={handleCopyMeetLink}
                            className="py-2.5 px-3 bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            {copiedMeetLink ? (
                              <>
                                <Check size={14} className="text-emerald-300" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>
                          <a
                            href={G3_WHATSAPP_GROUP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2.5 px-3 bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <MessageCircle size={14} className="text-[#25D366]" />
                            <span>WhatsApp Group</span>
                          </a>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5">
                          <Clock size={18} className="text-amber-300 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-xs sm:text-sm font-bold text-white">
                              Google Meet Link Will Appear Here Before Session Start
                            </p>
                            <p className="text-xs text-slate-200/90 leading-relaxed">
                              Register below so our team emails your personal Google Meet access link directly to your inbox as soon as the room opens.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={scrollToRegister}
                            className="flex-1 py-2.5 px-4 bg-brand-orange hover:bg-orange-600 text-white font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <span>Register Now</span>
                            <ArrowRight size={14} />
                          </button>
                          <a
                            href={G3_WHATSAPP_GROUP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2.5 px-4 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <MessageCircle size={14} />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Room Checklist Strip */}
                <div className="pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-200">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-amber-300 shrink-0" />
                    <span>Join 5 minutes before 8:00 PM WAT to settle in</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-300 shrink-0" />
                    <span>Keep your microphone muted upon entry into the room</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare size={14} className="text-sky-300 shrink-0" />
                    <span>Participate in Q&amp;A via the Google Meet chat &amp; raise hand</span>
                  </div>
                </div>
              </div>
            </div>
          </PageContainer>
        </section>
      )}

      {/* 1C. UNIFIED SESSION SUMMARIES & VIDEO RECAPS (TABBED SECTION TO PREVENT BUSY PAGE) */}
      {visibleSessions.length > 0 && (
        <section
          id="g3-session-summaries"
          className="py-14 sm:py-18 bg-[#F8FAFC] border-b border-slate-200/80 scroll-mt-24 text-left"
        >
          {/* Anchor hooks for direct section links */}
          <span id="g3-session-1-summary" className="sr-only scroll-mt-24" />
          <span id="g3-session-2-summary" className="sr-only scroll-mt-24" />

          <PageContainer>
            <div className="space-y-8">
              {/* Compact Session Switcher Toolbar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-brand-orange block">
                    G3 Summit 3.0 Archive · Summaries &amp; Videos
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-brand-blue font-display">
                    Select a Session to Read Notes &amp; Watch Video
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="G3 Summit Sessions"
                  className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl"
                >
                  {visibleSessions.map((sess, idx) => {
                    const isActive = currentActiveSession?.id === sess.id;
                    const shortLabel = sess.weekNumber || `Session 0${idx + 1}`;
                    return (
                      <button
                        key={sess.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveSessionId(sess.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                          isActive
                            ? "bg-brand-blue text-white shadow-xs"
                            : "text-slate-600 hover:text-brand-blue hover:bg-white/80"
                        }`}
                      >
                        <span>
                          {shortLabel} · {sess.speakerName.split(" ").slice(-1)[0]}
                        </span>
                        {sess.videoUrl && (
                          <Video
                            size={13}
                            className={isActive ? "text-brand-orange" : "text-slate-400"}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Session Content */}
              {currentActiveSession.id === "session-1" ? (
                <G3SessionOneSummary
                  whatsappGroupUrl={G3_WHATSAPP_GROUP_URL}
                  onJumpToRegister={scrollToRegister}
                  sessionData={currentActiveSession}
                  embedded
                />
              ) : currentActiveSession.id === "session-2" ? (
                <G3SessionTwoSummary
                  whatsappGroupUrl={G3_WHATSAPP_GROUP_URL}
                  onJumpToRegister={scrollToRegister}
                  sessionData={currentActiveSession}
                  embedded
                />
              ) : (
                <G3SessionDynamicView
                  session={currentActiveSession}
                  whatsappGroupUrl={G3_WHATSAPP_GROUP_URL}
                  onJumpToRegister={scrollToRegister}
                />
              )}
            </div>
          </PageContainer>
        </section>
      )}

      {/* 2. THE THREE INTERCONNECTED DIMENSIONS (GOD • GROWTH • GOALS) */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <PageContainer>
          <div className="max-w-3xl mb-12 text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-orange font-mono block mb-2">
              1. Background & Three Interconnected Dimensions
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight">
              God. Growth. Goals. — Integrated in Every Conversation
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
              The series explores personal development through three interconnected dimensions. Each weekly Saturday conversation integrates all three dimensions so participants build spiritual depth, personal capacity, and disciplined execution simultaneously.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {dimensions.map((dim) => {
              const IconComponent = dim.icon;
              return (
                <div
                  key={dim.number}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 hover:border-brand-blue/30 transition-all flex flex-col justify-between text-left shadow-xs"
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-orange">
                        <IconComponent size={22} />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
                        DIMENSION {dim.number}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-extrabold text-brand-blue font-display">
                        {dim.title}
                      </h3>
                      <p className="text-xs font-bold text-brand-orange uppercase tracking-wider mt-1">
                        {dim.subtitle}
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {dim.description}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-100 space-y-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Core Focus
                    </span>
                    {dim.points.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <CheckCircle2 size={14} className="text-brand-orange shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* FEATURED SPEAKERS & OFFICIAL SPEAKER BIO FLYERS */}
      <section id="g3-speakers" className="py-16 sm:py-20 bg-white border-b border-slate-200/80 scroll-mt-24">
        <PageContainer>
          <div className="space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6 text-left">
              <div className="max-w-2xl space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-orange font-mono block">
                  G3 Summit 2026 • Confirmed Speaker Lineup
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight">
                  Meet Our Opening Session Speakers
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Join our distinguished voices on <strong className="text-brand-blue">Saturday, 5th December 2026 at 8:00 PM</strong> as we kick off G3 Summit 2026 — <em>The Relevance Question</em>. Click any speaker flyer to view in full resolution or download to share.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 text-brand-orange text-xs font-bold font-mono self-start lg:self-auto">
                <Calendar size={14} />
                <span>SAT. 5TH DEC. 2026 • STARTS 8:00 PM</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
              {G3_WEEK1_SPEAKERS.map((speaker) => (
                <article
                  key={speaker.id}
                  className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden hover:border-brand-orange/40 hover:shadow-md transition-all flex flex-col text-left"
                >
                  {/* Official Speaker Bio Flyer */}
                  <div
                    onClick={() => openSpeakerFlyerModal(speaker)}
                    className="relative aspect-square w-full bg-slate-900 overflow-hidden cursor-pointer group border-b border-slate-200"
                    title={`View ${speaker.name} official G3 Summit speaker flyer`}
                  >
                    <img
                      src={speaker.flyerImage}
                      alt={`${speaker.name} — G3 Summit 2026 Speaker Bio Flyer (${speaker.dateLabel})`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-4 py-2 rounded-xl bg-white text-brand-blue text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg">
                        <ZoomIn size={14} className="text-brand-orange" />
                        <span>View Full Flyer</span>
                      </span>
                    </div>
                  </div>

                  {/* Speaker Details & Bio */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-brand-orange">
                          {speaker.sessionLabel}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-xl font-extrabold text-brand-blue font-display tracking-tight">
                          {speaker.name}
                        </h3>
                        <p className="text-xs font-semibold text-slate-500 mt-1 leading-snug">
                          {speaker.role}
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                        {speaker.bio.map((paragraph, idx) => (
                          <p key={idx}>{paragraph}</p>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-200/80">
                      <div className="flex flex-wrap gap-1.5">
                        {speaker.highlights.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openSpeakerFlyerModal(speaker)}
                          className="flex-1 px-3.5 py-2.5 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <ZoomIn size={13} />
                          <span>Enlarge Flyer</span>
                        </button>
                        <a
                          href={speaker.flyerImage}
                          download={speaker.downloadName}
                          className="px-3.5 py-2.5 bg-white hover:bg-slate-100 text-brand-blue border border-slate-300 text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-1.5"
                          title={`Download ${speaker.name} speaker flyer`}
                        >
                          <Download size={13} />
                          <span>Download</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 3. PROPOSED WEEKLY TOPICS (5 PROGRESSIVE CONVERSATIONS) */}
      <section id="g3-curriculum" className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200/80">
        <PageContainer>
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6 text-left">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-orange font-mono block mb-1.5">
                  3. Proposed Weekly Topics (5 Progressive Conversations)
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight">
                  Weekly Conversations & Key Focus Areas
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  The structure consists of five progressive conversations across December 2026 and the first Saturday of January 2027, with each topic building on the previous one.
                </p>
              </div>

              {/* FILTER TABS */}
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "WEEK 1", "WEEK 2", "WEEK 3", "WEEK 4", "WEEK 5"].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedWeekFilter(tag)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer font-mono ${
                      selectedWeekFilter === tag
                        ? "bg-brand-blue text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {tag === "ALL" ? "All 5 Weeks" : tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              {filteredWeeks.map((wk) => (
                <div
                  key={wk.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 hover:border-brand-blue/30 transition-all space-y-5 text-left shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 bg-brand-blue text-white text-xs font-bold rounded-lg font-mono">
                        {wk.weekNumber}
                      </span>
                      <span className="px-3 py-1 bg-brand-orange/10 border border-brand-orange/20 text-brand-orange text-xs font-bold rounded-lg font-mono">
                        {wk.dimensionsTag}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={13} className="text-brand-orange" /> {wk.date}
                      </span>
                      <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
                        <Clock size={13} /> {wk.time}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-2xl font-extrabold text-brand-blue font-display leading-snug">
                    {wk.title}
                  </h3>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {wk.description}
                  </p>

                  <div className="pt-4 border-t border-slate-100">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-brand-orange block mb-3">
                      Key Areas of Conversation:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {wk.keyAreas.map((area, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 font-medium"
                        >
                          <CheckCircle2 size={15} className="text-brand-orange shrink-0 mt-0.5" />
                          <span>{area}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 4. SPECIAL SESSIONS — SATURDAY, JANUARY 2, 2027 */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <PageContainer>
          <div className="space-y-10">
            <div className="max-w-3xl text-left">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-orange font-mono block mb-2">
                4. Special Sessions — Saturday, January 2, 2027
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight">
                Grand Finale Dual-Speaker Sessions
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
                The final Saturday of the G3 Series 2026/2027 (<strong className="text-brand-blue">Saturday, January 2, 2027</strong>) will feature two distinct sessions handled by two specialized speakers—combining mental and emotional readiness with practical goal execution for 2027.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {specialSessions.map((session, idx) => {
                const IconComp = session.icon;
                return (
                  <div
                    key={idx}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6 text-left relative overflow-hidden"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-3 py-1 rounded-md bg-brand-orange text-white text-[10px] font-black uppercase tracking-widest font-mono">
                          {session.sessionBadge}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-brand-blue shrink-0">
                          <IconComp size={20} />
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue font-display">
                          {session.title}
                        </h3>
                        <p className="text-sm font-bold text-brand-orange mt-1">
                          {session.subtitle}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 bg-white border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
                        <strong className="text-brand-blue">Session Facilitator Focus:</strong> {session.speakerNote}
                      </p>

                      <div className="space-y-2.5 pt-2">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                          The Conversation Will Explore:
                        </span>
                        {session.keyAreas.map((point, pIdx) => (
                          <div key={pIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                            <CheckCircle2 size={15} className="text-brand-orange shrink-0 mt-0.5" />
                            <span>{point}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 5 & 6. PROGRAMME STRUCTURE, EXPECTED OUTCOMES & PUBLICITY DIRECTION */}
      <section className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200/80">
        <PageContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Expected Outcomes (6) */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6 text-left shadow-xs">
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-orange font-mono block">
                  6. Expected Outcome
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-brand-blue font-display">
                  What Participants Will Gain by the End of G3 2026/2027
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ultimately, we want participants to move beyond merely making New Year resolutions to becoming more intentional about who they are, what they are developing and what they are working towards.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {expectedOutcomes.map((outcome, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 flex items-start gap-3"
                  >
                    <div className="w-6 h-6 rounded-full bg-brand-orange/15 text-brand-orange font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                      {outcome}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-slate-500">
                  G3 SERIES 2026/2027 — THE RELEVANCE QUESTION
                </span>
                <button
                  onClick={scrollToRegister}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:text-brand-blue transition-colors cursor-pointer"
                >
                  Reserve Your Spot Below <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Programme Structure (5) & Flyer/Publicity Direction (7) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-4 text-left shadow-xs flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center shrink-0">
                    <Layers size={20} />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange font-mono block">
                      5. Programme Structure & Speaker Arrangement
                    </span>
                    <h3 className="text-lg font-extrabold text-brand-blue font-display">
                      One Cohesive Conversation Each Saturday
                    </h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  One central speaker handles each weekly topic, exploring it through the three dimensions of <strong className="text-brand-blue">God, Growth and Goals</strong>. This ensures that each topic is treated as one complete conversation rather than three separate presentations.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  The final Saturday (<strong className="text-brand-blue">January 2, 2027</strong>) is the sole exception, featuring two speakers: one for the mental health conversation (<em>The Mind Behind the Goals</em>) and another for the vision and execution session (<em>From Vision to Execution</em>).
                </p>
              </div>

              <div className="bg-white border-2 border-brand-orange/30 rounded-2xl p-6 sm:p-7 space-y-5 text-left shadow-md flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange font-mono block">
                        Flyer, Publicity & Preparation Direction
                      </span>
                      <h3 className="text-lg font-extrabold text-brand-blue font-display">
                        Official G3 Summit Publicity Materials
                      </h3>
                    </div>
                  </div>
                  <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold font-mono border border-emerald-200">
                    Official Release
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  {/* Thumbnail */}
                  <div
                    onClick={openMainFlyerModal}
                    className="w-32 sm:w-36 aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0 cursor-pointer group relative bg-slate-900"
                  >
                    <img
                      src={G3_FLYER_IMAGE}
                      alt="G3 Summit 2026/2027 Official Flyer"
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <ZoomIn size={20} />
                    </div>
                  </div>

                  <div className="space-y-3 flex-1">
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      All weekly topics, speakers, and Saturday dates are clearly stated ahead of time on the official publicity flyer so prospective participants understand what each Saturday&apos;s conversation covers and can anticipate, prepare, and reflect meaningfully for every session.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={openMainFlyerModal}
                        className="px-4 py-2 bg-brand-blue hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <ZoomIn size={13} />
                        <span>Enlarge Flyer</span>
                      </button>
                      <a
                        href={G3_FLYER_IMAGE}
                        download="RMA_G3_Summit_2026_2027_Official_Flyer.png"
                        className="px-4 py-2 bg-white hover:bg-slate-50 text-brand-blue border border-slate-300 text-xs font-bold rounded-xl transition-all inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <Download size={13} />
                        <span>Download Flyer</span>
                      </a>
                      <button
                        onClick={scrollToRegister}
                        className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <span>Register Now</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* 7. DEDICATED GOOGLE FORM REGISTRATION SECTION */}
      <section
        id="g3-register"
        className="py-16 sm:py-20 bg-white scroll-mt-24"
      >
        <PageContainer>
          <div className="space-y-8">
            {/* Registration Heading & Supporting Text */}
            <div className="max-w-3xl space-y-3 text-left">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-orange block">
                G3 SERIES 2026/2027 — THE RELEVANCE QUESTION
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue font-display tracking-tight uppercase">
                REGISTER FOR G3 SERIES 2026/2027
              </h2>
              <p className="text-brand-orange font-semibold italic text-base sm:text-lg">
                The Human Advantage: Who Will You Become in a Changing World? (G3 — God. Growth. Goals.)
              </p>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Prepare to enter 2027 with the right mindset, a strong spiritual foundation, and practical direction. Complete the registration form below to secure your seat for all five Saturdays in December 2026 and January 2, 2027.
              </p>
            </div>

            {/* Native Embedded Google Form Container aligned with page content width */}
            <div className="w-full border border-slate-200 rounded-3xl bg-white overflow-hidden shadow-sm">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0E3A2F] via-emerald-700 to-amber-500" />

              {/* Clean Top Navigation Bar for G3 Registration Form */}
              <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-800 font-bold">
                  <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse" />
                  <span>Right-Minds Africa Hub — G3 Series 2026/2027 Registration Form</span>
                </div>
                <a
                  href={G3_GOOGLE_FORM_DIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-brand-orange hover:text-brand-blue font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                >
                  <span>Open Form in New Tab</span>
                  <ExternalLink size={11} />
                </a>
              </div>

              <div className="relative w-full bg-white min-h-[950px] sm:min-h-[1200px]">
                {isIframeLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 p-6 text-center">
                    <Loader2 size={28} className="text-brand-orange animate-spin mb-3" />
                    <p className="text-sm font-semibold text-brand-blue">
                      Loading G3 Summit 2026/2027 Registration Form…
                    </p>
                  </div>
                )}

                <iframe
                  src={G3_GOOGLE_FORM_EMBED_URL}
                  title="Register for G3 Series 2026/2027"
                  className="w-full h-[1200px] sm:h-[1350px] md:h-[1450px] border-0 block"
                  frameBorder={0}
                  marginHeight={0}
                  marginWidth={0}
                  onLoad={() => {
                    setIsIframeLoading(false);
                    iframeLoadCount.current += 1;
                    if (iframeLoadCount.current >= 2) {
                      setGoogleFormSubmitted(true);
                      setShowPostSubmitModal(true);
                    }
                  }}
                >
                  Loading…
                </iframe>
              </div>

              {/* Bottom Helper Bar (triggers popup on click if browser didn't reload iframe) */}
              <div className="border-t border-slate-200 bg-slate-50 px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-800">
                    Already clicked Submit on the Google Form?
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Your confirmation popup will trigger automatically upon submission. If it didn't open, click the button to get your email and WhatsApp link.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={G3_GOOGLE_FORM_DIRECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors px-2 py-1"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowPostSubmitModal(true)}
                    className="px-5 py-2.5 bg-brand-orange hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-sm transition-all shrink-0"
                  >
                    <CheckCircle2 size={15} className="text-white" />
                    <span>Get Confirmation Email &amp; WhatsApp Access &rarr;</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* =========================================================================
          AUTO-POPUP POST-SUBMISSION CONFIRMATION EMAIL & WHATSAPP MODAL
          ========================================================================= */}
      <AnimatePresence>
        {showPostSubmitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-gradient-to-br from-[#0E3A2F] via-[#12493b] to-[#0b2e25] text-white border-2 border-amber-400 rounded-3xl p-6 sm:p-8 max-w-xl w-full text-left shadow-2xl space-y-6 relative max-h-[92vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setShowPostSubmitModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold cursor-pointer transition-colors"
              >
                ✕
              </button>

              <div className="space-y-2 pr-6">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-[#25D366]/20 text-emerald-300 border border-[#25D366]/40 px-3 py-1 rounded-full font-mono">
                  <CheckCircle2 size={12} /> G3 Registration Form Received!
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold uppercase font-display tracking-tight text-white">
                  Instant Email Confirmation &amp; WhatsApp Onboarding
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                  Enter your name and email below so our automated system immediately sends your <strong>Official G3 Series 2026/2027 Confirmation Mail</strong> and invites you to our <strong>Official WhatsApp Community</strong>.
                </p>
              </div>

              {/* Live Google Meet Access (if published by Admin) */}
              {g3MeetConfig.enabled && activeMeetUrl && (
                <div className="p-4 bg-emerald-500/15 border border-emerald-400/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold block">
                      Live Summit Venue (Google Meet):
                    </span>
                    <span className="text-xs text-emerald-100">
                      {g3MeetConfig.scheduleLabel || "Saturday Live Session"}
                    </span>
                  </div>
                  <a
                    href={activeMeetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 bg-white hover:bg-slate-100 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    <Video size={16} className="text-emerald-700" />
                    <span>Join Google Meet</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}

              {/* Direct WhatsApp Community Button */}
              <div className="p-4 bg-white/10 border border-white/15 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold block">
                    Official G3 WhatsApp Group:
                  </span>
                  <span className="text-xs text-emerald-100">Join the participant cohort right away:</span>
                </div>
                <a
                  href={G3_WHATSAPP_GROUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <MessageCircle size={16} className="fill-slate-950" />
                  <span>Join WhatsApp Group</span>
                  <ExternalLink size={13} />
                </a>
              </div>

              {gfSuccess ? (
                <div className="bg-emerald-950/70 border border-emerald-400/40 rounded-2xl p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={24} className="text-[#25D366] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold">
                        Email Dispatched • REF: {gfSuccess.id}
                      </span>
                      <h4 className="text-base font-extrabold text-white">
                        Thank You, {gfSuccess.fullName}! Confirmation Sent.
                      </h4>
                      <p className="text-xs text-emerald-100/90 leading-relaxed">
                        We sent your official confirmation email with complete event schedules to <strong>{gfSuccess.email}</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href={G3_WHATSAPP_GROUP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md"
                    >
                      <MessageCircle size={15} className="fill-slate-950" />
                      <span>Open G3 WhatsApp Group</span>
                      <ExternalLink size={13} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowPostSubmitModal(false)}
                      className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleGoogleFormQuickConfirm} className="space-y-3.5">
                  {gfError && (
                    <div className="p-3 bg-rose-500/20 border border-rose-400/40 rounded-xl text-xs text-rose-100 flex items-center gap-2">
                      <AlertCircle size={15} className="shrink-0 text-rose-300" />
                      <span>{gfError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-emerald-100 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={gfName}
                        onChange={(e) => setGfName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-emerald-100 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={gfEmail}
                        onChange={(e) => setGfEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-emerald-100 mb-1">
                        Phone / WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={gfPhone}
                        onChange={(e) => setGfPhone(e.target.value)}
                        placeholder="+234 800 000 0000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-emerald-100 mb-1">
                        Role / Category
                      </label>
                      <select
                        value={gfRole}
                        onChange={(e) => setGfRole(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        {G3_ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={gfSending}
                    className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
                  >
                    {gfSending ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Sending Confirmation Email...</span>
                      </>
                    ) : (
                      <>
                        <Mail size={16} />
                        <span>Send Confirmation Email &amp; Open WhatsApp</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          FULL-SCREEN OFFICIAL G3 SUMMIT & SPEAKER FLYER LIGHTBOX MODAL
          ========================================================================= */}
      <AnimatePresence>
        {activeFlyerModal && (
          <div
            onClick={() => setActiveFlyerModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-md overflow-y-auto cursor-zoom-out"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full bg-slate-900 border border-white/20 rounded-3xl overflow-hidden shadow-2xl cursor-default text-left flex flex-col"
            >
              {/* Header Controls */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 bg-slate-950/70 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-orange animate-pulse" />
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-tight text-white font-display">
                      {activeFlyerModal.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {activeFlyerModal.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={activeFlyerModal.src}
                    download={activeFlyerModal.downloadName}
                    className="px-3.5 py-1.5 bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveFlyerModal(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold cursor-pointer transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Flyer High-Res Image Canvas */}
              <div className="p-3 sm:p-6 bg-black/60 flex items-center justify-center max-h-[75vh] overflow-auto">
                <img
                  src={activeFlyerModal.src}
                  alt={activeFlyerModal.title}
                  className="max-h-[72vh] w-auto max-w-full rounded-2xl shadow-2xl object-contain border border-white/10"
                />
              </div>

              {/* Footer Meta & Action Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-5 border-t border-white/10 bg-slate-950/80 gap-3 text-xs text-slate-300">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="tel:+2348039809016"
                    className="flex items-center gap-1.5 text-brand-orange hover:text-amber-400 font-bold font-mono transition-colors"
                  >
                    <Phone size={13} /> +234 803 980 9016
                  </a>
                  <span className="text-slate-500">•</span>
                  <a
                    href="tel:+2347010943003"
                    className="flex items-center gap-1.5 text-brand-orange hover:text-amber-400 font-bold font-mono transition-colors"
                  >
                    +234 701 094 3003
                  </a>
                  <span className="text-slate-500">•</span>
                  <a
                    href="https://www.facebook.com/RightMAHub"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-slate-300 hover:text-brand-orange inline-flex items-center gap-1.5 transition-colors"
                    title="Follow RightMinds Africa Hub on Facebook (@RightMAHub)"
                  >
                    <Facebook size={13} className="text-[#1877F2] fill-[#1877F2]" />
                    <span>@RightMAHub</span>
                  </a>
                  <span className="text-slate-500">•</span>
                  <span className="font-mono text-slate-300">rmahub.ai.studio/g3</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFlyerModal(null);
                    scrollToRegister();
                  }}
                  className="px-4 py-2 bg-brand-orange hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                >
                  <span>Register for G3 Summit</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
