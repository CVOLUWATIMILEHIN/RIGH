/**
 * Centralized frontend error masking & admin authentication header utilities.
 * Ensures no stack traces, database details, provider diagnostics, or internal
 * paths are ever surfaced to end users.
 */

const TECHNICAL_LEAK_PATTERNS: RegExp[] = [
  /\{[\s\S]*\}/, // Raw JSON blobs (e.g. Firestore error context)
  /\b(firestore|firebase|firebaseerror|grpc|authinfo|getaddrinfo)\b/i,
  /\b(permission_denied|permission-denied|unauthenticated|failed_precondition|deadline_exceeded|resource_exhausted|internal_error)\b/i,
  /\b(typeerror|referenceerror|syntaxerror|rangeerror|urierror|evalerror|aggregateerror)\b/i,
  /\b(econnrefused|econnreset|enotfound|etimedout|epipe|ehostunreach)\b/i,
  /\b(sql|postgres|postgresql|supabase|pgrst|rls|row-level security)\b/i,
  /\b(smtp|nodemailer|resend|paystack|googleapis|identitytoolkit|vercel)\b/i,
  /\b(node_modules|server\.ts|src\/|api\/|dist\/|webpack|vite)\b/i,
  /\b(passworddigest|smtppass|resendapikey|authorization|bearer\s+[a-z0-9._-]+|sk_live_|sk_test_|re_[a-z0-9]+)\b/i,
  /https?:\/\/[^\s]+/i,
  /\b(localhost|127\.0\.0\.1|0\.0\.0\.0):\d+/i,
  /\bat\s+\S+\s*\([^)]+:\d+:\d+\)/i, // Stack trace frames
  /unexpected token|json\.parse|cannot read propert|is not a function|is not defined/i,
  /missing or insufficient permissions/i,
];

const NETWORK_ERROR_PATTERNS: RegExp[] = [
  /failed to fetch/i,
  /networkerror/i,
  /network request failed/i,
  /load failed/i,
  /client is offline/i,
  /aborterror/i,
  /timed?\s*out/i,
];

const AUTH_DENIED_PATTERNS: RegExp[] = [
  /permission[_-]denied/i,
  /missing or insufficient permissions/i,
  /unauthenticated/i,
  /auth\/requires-recent-login/i,
  /forbidden/i,
  /unauthorized/i,
];

export function generateClientRefCode(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(4);
      crypto.getRandomValues(bytes);
      const hex = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      return `REF-${hex.slice(0, 6)}`;
    }
  } catch {
    // Fallback below
  }
  return `REF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function getSafeErrorMessage(
  err: unknown,
  fallback = "Unable to complete your request right now. Please try again later."
): string {
  let raw = "";
  if (typeof err === "string") {
    raw = err.trim();
  } else if (err && typeof err === "object") {
    const maybeObj = err as { message?: unknown; error?: unknown; code?: unknown };
    if (typeof maybeObj.message === "string" && maybeObj.message.trim()) {
      raw = maybeObj.message.trim();
    } else if (typeof maybeObj.error === "string" && maybeObj.error.trim()) {
      raw = maybeObj.error.trim();
    }
  }

  if (!raw) {
    return fallback;
  }

  if (NETWORK_ERROR_PATTERNS.some((re) => re.test(raw))) {
    return "Unable to reach the service right now. Please check your connection and try again.";
  }

  if (AUTH_DENIED_PATTERNS.some((re) => re.test(raw))) {
    return "Access denied. Please sign in with an authorized account and try again.";
  }

  // Strip firebase error code prefixes like "Firebase: Error (auth/...)."
  if (/^firebase:/i.test(raw) || /\(auth\/[a-z-]+\)/i.test(raw)) {
    return fallback;
  }

  if (TECHNICAL_LEAK_PATTERNS.some((re) => re.test(raw))) {
    return fallback;
  }

  // Reject excessively long or multi-line messages that may contain dumps
  if (raw.length > 220 || raw.includes("\n")) {
    return fallback;
  }

  return raw;
}

export function getAdminAuthToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw =
      window.localStorage.getItem("rma_current_logged_in_user") ||
      window.sessionStorage.getItem("rma_current_logged_in_user");
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === "string" && parsed.token.trim().length > 10) {
      return parsed.token.trim();
    }
  } catch {
    // Ignore storage read errors
  }
  return "";
}

export function getFirebaseIdToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const token = (window as any).__rma_fb_id_token;
    if (typeof token === "string" && token.trim().length > 20) {
      return token.trim();
    }
  } catch {
    // Ignore global read errors
  }
  return "";
}

export function getAdminAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Requested-With": "XMLHttpRequest",
    ...extra,
  };
  const token = getAdminAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const fbToken = getFirebaseIdToken();
  if (fbToken && !headers["X-Firebase-Id-Token"]) {
    headers["X-Firebase-Id-Token"] = fbToken;
  }
  return headers;
}

export function isSafeExternalUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim(), window.location.origin);
    return ["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function containsSensitiveConsoleData(text: string): boolean {
  if (!text) return false;
  return (
    /authinfo|passworddigest|smtppass|resendapikey|supabaseanonkey|sk_live_|sk_test_|bearer\s+[a-z0-9._-]{12,}/i.test(
      text
    ) ||
    /permission[_-]denied|missing or insufficient permissions|firestore error/i.test(text)
  );
}
