// Types shared by the browser app and the Netlify functions.

export type Language = "english" | "filipino" | "taglish";

export const LANGUAGE_LABELS: Record<Language, string> = {
  english: "English",
  filipino: "Filipino",
  taglish: "Taglish",
};

/** Materials gathered from the user, already redacted in the browser. */
export interface Materials {
  resumeText: string;
  jobText: string;
  jobUrl?: string;
  extraSources: { label: string; url?: string; text: string }[];
  note?: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  highlights: string[];
}

export interface CandidateProfile {
  headline: string;
  summary: string;
  experience: ExperienceItem[];
  skills: string[];
  education: string[];
  certifications: string[];
  projects: string[];
  achievements: string[];
}

export interface JobProfile {
  company: string;
  title: string;
  location: string;
  responsibilities: string[];
  qualifications: string[];
  requiredSkills: string[];
  niceToHave: string[];
}

export interface ExtractResult {
  candidate: CandidateProfile;
  job: JobProfile;
  sourceNotes: string[];
}

export type FitLevel = "strong" | "good" | "partial" | "stretch";

export interface AnalysisResult {
  profileSummary: string;
  strengths: { title: string; evidence: string }[];
  transferableSkills: { skill: string; howItApplies: string }[];
  alignment: {
    fitLevel: FitLevel;
    verdict: string;
    matches: { requirement: string; evidence: string }[];
  };
  gaps: { gap: string; severity: "low" | "medium" | "high"; howToAddress: string }[];
  recruiterView: {
    firstImpression: string;
    concerns: string[];
    whatWouldImpress: string[];
  };
  preparationPlan: { action: string; why: string }[];
}

export interface StarAnswer {
  situation: string;
  task: string;
  action: string;
  result: string;
}

export interface InterviewQuestion {
  category: string;
  question: string;
  whyAsked: string;
  answer: string;
  star: StarAnswer | null;
  keyPoints: string[];
  followUps: string[];
  needsPersonalDetail: string;
}

export interface QuestionSet {
  questions: InterviewQuestion[];
}

/** Stages of AI generation. Each is a separate, short request so it fits serverless time limits. */
export type Stage = "extract" | "analysis" | "behavioral" | "role";

export interface GenerateRequest {
  stage: Stage;
  language: Language;
  materials: Materials;
  /** Reviewed (user-corrected) profile; required for every stage after "extract". */
  profile?: ExtractResult;
}

/** One line of the NDJSON stream returned by /api/generate. */
export type StreamEvent =
  | { t: "start"; model: string }
  | { t: "chunk"; d: string }
  | { t: "ping" }
  | { t: "done" }
  | { t: "error"; code: ErrorCode; message: string };

export type ErrorCode =
  | "bad_request"
  | "not_configured"
  | "rate_limited"
  | "provider_error"
  | "blocked"
  | "timeout"
  | "too_many_requests"
  | "privacy_restricted"
  | "subscription_required";

export interface FetchPageResponse {
  ok: boolean;
  url: string;
  title?: string;
  text?: string;
  /** Machine-readable reason when ok=false. */
  reason?: "invalid_url" | "blocked_host" | "login_required" | "http_error" | "not_html" | "too_little_text" | "timeout" | "too_large" | "network";
  /** Human-readable explanation, safe to show to the user. */
  message?: string;
  /** True when structured JobPosting data was found on the page. */
  structured?: boolean;
}

/** Input limits, enforced on both client and server. */
export const LIMITS = {
  resumeChars: 30000,
  jobChars: 20000,
  extraChars: 12000,
  extraSources: 3,
  noteChars: 1500,
  fileBytes: 8 * 1024 * 1024,
} as const;

// ---------------------------------------------------------------------------
// Live Interview Copilot
// ---------------------------------------------------------------------------

export const COPILOT_LIMITS = {
  questionChars: 600,
  contextChars: 1200,
} as const;

export interface CopilotRequest {
  /** The interviewer's question as transcribed or typed. */
  question: string;
  language: Language;
  /** The reviewed candidate + job profile (already free of contact details). */
  profile: ExtractResult;
  /** A little preceding transcript, to understand follow-up questions. */
  context?: string;
  /** True only for the built-in fictional demo profile; server verifies the profile itself. */
  demoMode?: boolean;
  /** "shorter" (20–35 words) or "simpler" (plain everyday words, 40–70). Default: 50–90 words, about 20–40 s spoken. */
  style?: AnswerStyle;
  /** The last few questions in this interview and the profile line each answer used (max 3), so answers don't repeat. */
  history?: CopilotHistoryItem[];
}

export interface CopilotHistoryItem {
  question: string;
  /** The profile line the earlier answer used as its example, if any. */
  example?: string;
}

export type AnswerStyle = "default" | "shorter" | "simpler";

/** How well the candidate's real background supports the answer. Computed by the server, never taken from the model. */
export type EvidenceSupport = "strong" | "partial" | "none";

/** A numbered line of the reviewed profile that answers can cite ("S3"). */
export interface SourceLine {
  id: string;
  text: string;
}

export interface VerifiedClaim {
  text: string;
  sourceId: string;
  /** The exact resume/profile text that supports the claim. */
  sourceText: string;
}

export type UnsupportedKind = "claim" | "number" | "date" | "name" | "job-only";

export interface UnsupportedItem {
  text: string;
  kind: UnsupportedKind;
  reason: string;
}

export interface CopilotTiming {
  /** Total time inside the server function. */
  serverMs: number;
  /** Time waiting for the AI model. */
  modelMs: number;
  model: string;
  attempts: number;
}

export interface CopilotSuggestion {
  /** The question as the AI understood it (cleaned up from the transcript). */
  question: string;
  /** 50–90 word (about 20–40 s), first-person, natural spoken answer. */
  answer: string;
  keyPoints: string[];
  /** Claims in the answer that cite a profile line and passed verification. */
  verified: VerifiedClaim[];
  /** Claims, names, dates and numbers that could not be verified against the profile. */
  unsupported: UnsupportedItem[];
  /** Exact profile text the answer relies on (deduplicated source lines). */
  evidence: string[];
  /** What the profile doesn't show, if anything. */
  missingEvidence: string;
  support: EvidenceSupport;
  /** An honest version using only verified facts, offered when the main answer isn't fully supported. */
  alternative: string;
  timing?: CopilotTiming;
}
