// Interview coach: types and rules shared by the browser and the /api/coach function.
// Practice questions are general (no resume, no profile), so the coach can use real AI for
// everyone. Answers are cleaned of contact details in the browser before they are sent.

export const QUESTION_TYPES = ["intro", "hr", "behavioral", "situational", "technical"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const COACH_LANGUAGES = ["english", "taglish"] as const;
export type CoachLanguage = (typeof COACH_LANGUAGES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  intro: "Tell me about yourself",
  hr: "HR and motivation",
  behavioral: "Behavioral (past experience)",
  situational: "Situational (what would you do)",
  technical: "Skills and tools",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/** The five things every answer is scored on, in plain words. */
export const SCORE_KEYS = ["relevance", "structure", "clarity", "confidence", "grammar"] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export const SCORE_LABELS: Record<ScoreKey, { name: string; help: string }> = {
  relevance: { name: "Answers the question", help: "Did you answer what was actually asked?" },
  structure: { name: "Structure", help: "Is there a clear beginning, middle and end (STAR for stories)?" },
  clarity: { name: "Clear and simple", help: "Short sentences, easy to follow, no rambling." },
  confidence: { name: "Sounds confident", help: "Owns the work (\"I did\"), few maybes and apologies." },
  grammar: { name: "Grammar and wording", help: "Correct, natural English a client trusts." },
};

/** How much each score counts toward the overall 0 to 100 score. */
export const SCORE_WEIGHTS: Record<ScoreKey, number> = { relevance: 0.25, structure: 0.25, clarity: 0.2, confidence: 0.15, grammar: 0.15 };

export const COACH_LIMITS = {
  roleChars: 60,
  questionChars: 400,
  answerChars: 2500,
  answerMinWords: 5,
  avoidItems: 12,
  avoidChars: 200,
  questionCount: { min: 3, max: 6 },
};

export interface CoachQuestion {
  id: string;
  text: string;
  type: QuestionType;
  difficulty: Difficulty;
  role: string;
  /** What a good interviewer listens for, in one or two plain sentences. */
  lookFor: string;
  source: "bank" | "ai";
  /** The interview format it was asked in (recruiter call, discovery call…). Display only, never stored in the account. */
  format?: string;
}

export interface CoachEvaluation {
  /** 0 to 100, worked out on the server from the five scores (not chosen by the AI). */
  overall: number;
  scores: Record<ScoreKey, number>; // each 1 to 10
  verdict: string;
  didWell: { point: string; quote: string }[];
  improve: { point: string; why: string; how: string; quote: string }[];
  grammarFixes: { original: string; better: string }[];
  /** For stories (behavioral and situational): which STAR parts the answer has. */
  star: { situation: boolean; task: boolean; action: boolean; result: boolean } | null;
  betterAnswer: string;
  nextStep: string;
  /** "ai" = scored by Gemini; "quick-check" = simple checks in the browser, not AI. */
  source: "ai" | "quick-check";
  model?: string;
}

export type CoachRequest =
  | { action: "questions"; role: string; type: QuestionType; difficulty: Difficulty; count: number; avoid: string[]; language: CoachLanguage; freeTierNotice: boolean }
  | { action: "evaluate"; role: string; type: QuestionType; difficulty: Difficulty; question: string; answer: string; language: CoachLanguage; freeTierNotice: boolean };

export function overallFromScores(scores: Record<ScoreKey, number>): number {
  const total = SCORE_KEYS.reduce((sum, key) => sum + scores[key] * SCORE_WEIGHTS[key], 0);
  return Math.max(0, Math.min(100, Math.round(total * 10)));
}

export function scoreBand(overall: number): { label: string; tone: "low" | "mid" | "good" | "great" } {
  if (overall >= 85) return { label: "Excellent", tone: "great" };
  if (overall >= 70) return { label: "Good", tone: "good" };
  if (overall >= 50) return { label: "Getting there", tone: "mid" };
  return { label: "Needs work", tone: "low" };
}

/** Lower-case words only, so a quote can be found in the answer despite punctuation or case. */
export function normaliseForMatch(text: string): string {
  return text.toLowerCase().replace(/[‘’`]/g, "'").replace(/[^\p{L}\p{N}'\s]/gu, " ").replace(/\s+/g, " ").trim();
}

/** True when the quoted words really appear, in order, in the person's answer. */
export function quoteInAnswer(quote: string, answer: string): boolean {
  const q = normaliseForMatch(quote);
  if (!q || q.split(" ").length < 2) return false;
  return ` ${normaliseForMatch(answer)} `.includes(` ${q} `);
}
