export interface ViewSeoEntry {
  title: string;
  description: string;
  keywords?: string;
  noindex?: boolean;
}

const DEFAULT_SEO: ViewSeoEntry = {
  title: "Right Minds Africa Hub | Leadership & Mindset Empowerment",
  description:
    "Right Minds Africa (RMA) & Corper Impact Initiative empower African youths, students, and corps members through mindset coaching, leadership, and skills."
};

export const VIEW_SEO_METADATA: Record<string, ViewSeoEntry> = {
  home: DEFAULT_SEO,
  "about-overview": {
    title: "About Right Minds Africa Hub | Our Story & Mandate",
    description:
      "Learn how Right Minds Africa Hub empowers young professionals, undergraduates, teenagers, and NYSC corps members with leadership and mindset training."
  },
  "about-vision-mission": {
    title: "Vision & Mission | Right Minds Africa Hub",
    description:
      "Explore the vision and mission driving Right Minds Africa Hub to raise purpose-driven, resilient, and career-ready leaders across Africa."
  },
  "about-philosophy": {
    title: "Our Philosophy: Think • Live • Lead | Right Minds Africa",
    description:
      "Discover the Think • Live • Lead mindset re-engineering framework powering personal growth and leadership excellence at Right Minds Africa Hub."
  },
  "about-team": {
    title: "Core Leadership Team | Right Minds Africa Hub",
    description:
      "Meet the executives and team leads steering Right Minds Africa Hub, led by Founder & Executive Director Gracious-Esther."
  },
  volunteers: {
    title: "Meet Our Volunteers | Right Minds Africa Hub",
    description:
      "Meet the dedicated Right Minds Africa volunteers serving across Creatives, Communications, Programmes, Community Engagement, Research, and Partnerships."
  },
  "volunteer-application": {
    title: "Volunteer & Internship Application | Right Minds Africa",
    description:
      "Apply to volunteer or intern with Right Minds Africa Hub across our six departments and contribute to youth leadership and impact across Africa."
  },
  "get-involved-volunteer": {
    title: "Volunteer & Internship Application | Right Minds Africa",
    description:
      "Apply to volunteer or intern with Right Minds Africa Hub across our six departments and contribute to youth leadership and impact across Africa."
  },
  "initiatives-cii": {
    title: "Corper Impact Initiative (CII) | Right Minds Africa Hub",
    description:
      "Join the Corper Impact Initiative (CII) empowering NYSC corps members across Nigeria with career clarity, CV coaching, and community impact projects."
  },
  "initiatives-yap": {
    title: "Youth Advisory Program (YAP) | Right Minds Africa Hub",
    description:
      "Explore the Youth Advisory Program (YAP) Conference connecting young Africans with executive mentorship, strategic advice, and growth pathways."
  },
  "initiatives-g3": {
    title: "G3 Summit (Glow, Grow & Gather) | Right Minds Africa",
    description:
      "Join the G3 Summit by Right Minds Africa Hub for holistic personal transformation, leadership networking, and actionable career strategies."
  },
  "hangout-smd": {
    title: "Hangout with SMD — Zaria Reboot 2027 | Right Minds Africa Hub",
    description:
      "Register for Hangout with SMD (Zaria Reboot 2027 Edition) hosted by Gracious-Esther (SoundMind-DOCTOR). Theme: Reflect • Reset • Refocus. Saturday, 9th January 2027 in Zaria, Nigeria."
  },
  "initiatives-projects": {
    title: "Community Impact Projects | Right Minds Africa Hub",
    description:
      "See civic action drives, outreach programs, and community development projects led by Right Minds Africa Hub chapters and fellows."
  },
  "teen-bootcamp": {
    title: "Teen Leadership Bootcamp | Right Minds Africa Hub",
    description:
      "Register teenagers for the RMA Teen Leadership Bootcamp building digital confidence, emotional resilience, and future-ready leadership habits."
  },
  "programs-seminar": {
    title: "Monthly Seminars | Right Minds Africa Hub",
    description:
      "Attend Right Minds Africa monthly seminars on leadership, career positioning, emotional intelligence, and cognitive mindset mastery."
  },
  "programs-reinvention": {
    title: "Monthly Reinvention Cohorts | Right Minds Africa Hub",
    description:
      "Transform habits, productivity, and purpose through Right Minds Africa Monthly Reinvention coaching cohorts."
  },
  "programs-leadership": {
    title: "Leadership Development | Right Minds Africa Hub",
    description:
      "Structured leadership development programs equipping African youths and emerging professionals with ethics, clarity, and execution skills."
  },
  "programs-bootcamps": {
    title: "Skill Acquisition Bootcamps | Right Minds Africa Hub",
    description:
      "Build practical digital, design, communication, and workplace skills through Right Minds Africa hands-on bootcamps."
  },
  courses: {
    title: "RMA Academy & Online Courses | Right Minds Africa Hub",
    description:
      "Enroll in self-paced courses, certifications, and leadership tracks on the Right Minds Africa Academy."
  },
  "my-learning": {
    title: "My Learning Dashboard | RMA Academy",
    description:
      "Access your enrolled Right Minds Africa courses, lesson progress, and completion certificates.",
    noindex: true
  },
  "events-upcoming": {
    title: "Upcoming Events | Right Minds Africa Hub",
    description:
      "Browse upcoming Right Minds Africa conferences, cohorts, seminars, and youth empowerment events."
  },
  "events-calendar": {
    title: "Event Calendar | Right Minds Africa Hub",
    description:
      "View the official schedule of Right Minds Africa summits, training cohorts, and community sessions."
  },
  "events-past": {
    title: "Past Events Archive | Right Minds Africa Hub",
    description:
      "Recap highlights and milestones from previous Right Minds Africa summits, workshops, and CII cohorts."
  },
  "impact-dashboard": {
    title: "Our Impact Metrics | Right Minds Africa Hub",
    description:
      "See Right Minds Africa impact statistics across Nigeria and Africa, including trained youths, corps members, and community projects."
  },
  "impact-stories": {
    title: "Stories of Change | Right Minds Africa Hub",
    description:
      "Read real transformation stories and testimonials from Right Minds Africa alumni, corps members, students, and mentors."
  },
  "impact-reports": {
    title: "Impact Reports | Right Minds Africa Hub",
    description:
      "Review annual impact reports and program outcomes published by Right Minds Africa Hub."
  },
  "get-involved-community": {
    title: "Join Our Community | Right Minds Africa Hub",
    description:
      "Connect with the Right Minds Africa network of growth-minded students, graduates, and young professionals across Africa."
  },
  "get-involved-partner": {
    title: "Partner With Right Minds Africa | Corporate & NGO",
    description:
      "Collaborate with Right Minds Africa Hub to sponsor youth leadership bootcamps, NYSC impact initiatives, and community development."
  },
  "get-involved-donate": {
    title: "Support & Donate | Right Minds Africa Hub",
    description:
      "Support scholarships, teen bootcamps, and youth empowerment drives at Right Minds Africa Hub."
  },
  "resources-articles": {
    title: "Articles & Insights | Right Minds Africa Hub",
    description:
      "Read articles and guides on mindset mastery, career growth, NYSC impact, and youth leadership from Right Minds Africa."
  },
  "resources-videos": {
    title: "Workshops & Videos | Right Minds Africa Hub",
    description:
      "Watch recorded masterclasses, seminars, and leadership talks by Right Minds Africa mentors."
  },
  "resources-podcasts": {
    title: "Podcasts & Audio Sessions | Right Minds Africa Hub",
    description:
      "Listen to audio teachings and leadership conversations from Right Minds Africa Hub."
  },
  "resources-downloads": {
    title: "Workbooks & Downloads | Right Minds Africa Hub",
    description:
      "Download free career guides, personal development workbooks, and leadership toolkits from Right Minds Africa."
  },
  "resources-gallery": {
    title: "Photo Gallery | Right Minds Africa Hub",
    description:
      "Explore moments from Right Minds Africa conferences, CII outreach drives, and leadership bootcamps."
  },
  "resources-faqs": {
    title: "Frequently Asked Questions (FAQs) | Right Minds Africa",
    description:
      "Find answers about joining Right Minds Africa, the Corper Impact Initiative, volunteering, bootcamps, and partnerships."
  },
  contact: {
    title: "Contact Us | Right Minds Africa Hub (+234 803 980 9016)",
    description:
      "Reach Right Minds Africa Hub at rightmindsafrica@gmail.com or +234 803 980 9016 for partnerships, coaching, volunteering, and support."
  },
  admin: {
    title: "Admin CMS Portal | Right Minds Africa Hub",
    description: "Authorized Right Minds Africa administration portal.",
    noindex: true
  },
  "verify-email": {
    title: "Email Verification | Right Minds Africa Hub",
    description: "Verify your Right Minds Africa Hub account email address.",
    noindex: true
  },
  "verify-email-success": {
    title: "Email Verified | Right Minds Africa Hub",
    description: "Your Right Minds Africa Hub email verification is complete.",
    noindex: true
  }
};

function upsertMetaTag(
  attrName: "name" | "property",
  attrValue: string,
  content: string
): void {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector(
    `meta[${attrName}="${attrValue}"]`
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applySeoForView(view: string, path: string): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  const entry = VIEW_SEO_METADATA[view] || DEFAULT_SEO;
  const origin = window.location.origin || "https://rmahub.ai.studio";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${origin}${normalizedPath === "//" ? "/" : normalizedPath}`;

  document.title = entry.title;

  upsertMetaTag("name", "description", entry.description);
  upsertMetaTag(
    "name",
    "robots",
    entry.noindex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
  );

  upsertMetaTag("property", "og:title", entry.title);
  upsertMetaTag("property", "og:description", entry.description);
  upsertMetaTag("property", "og:url", canonicalUrl);

  upsertMetaTag("name", "twitter:title", entry.title);
  upsertMetaTag("name", "twitter:description", entry.description);

  let canonicalLink = document.head.querySelector(
    'link[rel="canonical"]'
  ) as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement("link");
    canonicalLink.rel = "canonical";
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;
}
