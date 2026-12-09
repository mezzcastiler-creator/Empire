// Request guards shared by the functions: same-origin check, best-effort throttling, input validation.

import { LIMITS, type GenerateRequest, type Language, type Stage } from "../../shared/types";
import { normalizeExtract } from "../../shared/validate";

/** Reject cross-site calls so other websites can't spend this app's AI quota. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Modern browsers send Sec-Fetch-Site for same-origin fetches. Do not
    // silently allow origin-less cross-site/scripted requests.
    return req.headers.get("sec-fetch-site") === "same-origin";
  }
  try {
    const requestUrl = new URL(req.url);
    const suppliedOrigin = new URL(origin);
    return suppliedOrigin.origin === requestUrl.origin;
  } catch {
    return false;
  }
}

// Best-effort, per-instance throttle. Serverless instances are short-lived, so this only
// slows down obvious abuse; it is not a security boundary.
const hits = new Map<string, number[]>();
export function throttle(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const STAGES: Stage[] = ["extract", "analysis", "behavioral", "role"];
const LANGS: Language[] = ["english", "filipino", "taglish"];

const str = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.length <= max ? v : null;

/** Validate and sanitise a /api/generate request body. Returns an error message or the clean request. */
export function validateGenerateRequest(body: unknown): { ok: true; value: GenerateRequest } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "Request body must be a JSON object." };
  const b = body as Record<string, unknown>;

  if (!STAGES.includes(b.stage as Stage)) return { ok: false, error: "Unknown generation stage." };
  const language = LANGS.includes(b.language as Language) ? (b.language as Language) : "english";

  const m = b.materials as Record<string, unknown> | undefined;
  if (!m || typeof m !== "object") return { ok: false, error: "Missing materials." };

  const resumeText = str(m.resumeText, LIMITS.resumeChars);
  if (resumeText === null || resumeText.trim().length < 150) {
    return { ok: false, error: "Resume text is missing or too short (minimum 150 characters)." };
  }
  const jobText = str(m.jobText ?? "", LIMITS.jobChars);
  if (jobText === null) return { ok: false, error: "Job description is too long." };

  const jobUrl = typeof m.jobUrl === "string" && m.jobUrl.length <= 2000 && /^https?:\/\//i.test(m.jobUrl) ? m.jobUrl : undefined;

  const rawExtra = Array.isArray(m.extraSources) ? m.extraSources : [];
  if (rawExtra.length > LIMITS.extraSources) return { ok: false, error: "Too many additional sources." };
  const extraSources: GenerateRequest["materials"]["extraSources"] = [];
  for (const e of rawExtra) {
    const x = e as Record<string, unknown>;
    const label = str(x?.label, 60);
    const text = str(x?.text, LIMITS.extraChars);
    if (!label || text === null) return { ok: false, error: "An additional source is invalid or too long." };
    const url = typeof x.url === "string" && /^https?:\/\//i.test(x.url) && x.url.length <= 2000 ? x.url : undefined;
    if (text.trim()) extraSources.push({ label: label.replace(/["<>]/g, ""), url: url?.replace(/["<>]/g, ""), text });
  }

  const note = str(m.note ?? "", LIMITS.noteChars);
  if (note === null) return { ok: false, error: "Background note is too long." };

  let profile: GenerateRequest["profile"];
  if (b.stage !== "extract") {
    if (typeof b.profile !== "object" || b.profile === null || Array.isArray(b.profile)) return { ok: false, error: "Missing reviewed profile." };
    if (JSON.stringify(b.profile).length > 40000) return { ok: false, error: "Reviewed profile is too large." };
    const rawProfile = b.profile as Record<string, unknown>;
    const candidate = rawProfile.candidate as Record<string, unknown> | undefined;
    const job = rawProfile.job as Record<string, unknown> | undefined;
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate) || !Array.isArray(candidate.experience)) {
      return { ok: false, error: "The reviewed candidate profile is incomplete. Please review it and try again." };
    }
    if (!job || typeof job !== "object" || Array.isArray(job)) {
      return { ok: false, error: "The reviewed job profile is incomplete. Please review it and try again." };
    }
    // Normalise every nested field before prompt construction. This prevents
    // malformed client payloads (e.g. experience without highlights) crashing a function.
    profile = normalizeExtract(rawProfile);
  }

  return {
    ok: true,
    value: {
      stage: b.stage as Stage,
      language,
      materials: { resumeText, jobText, jobUrl: jobUrl?.replace(/["<>]/g, ""), extraSources, note: note || undefined },
      profile,
    },
  };
}
