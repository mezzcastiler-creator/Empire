// Practice history and progress. Saved on this device (the answer text never leaves it unless
// the person asks for AI feedback). Signed-in members also keep a score summary in their
// account (see cloud.ts), so progress follows them to another device.

import { SCORE_KEYS, SCORE_LABELS, type CoachEvaluation, type Difficulty, type QuestionType, type ScoreKey } from "../../shared/coach";

export interface HistoryEntry {
  id: string;
  at: string;
  role: string;
  type: QuestionType;
  difficulty: Difficulty;
  question: string;
  /** Kept on this device only. Empty for entries that came from the account. */
  answer: string;
  overall: number;
  scores: Record<ScoreKey, number>;
  topTip: string;
  source: "ai" | "quick-check";
  /** Full feedback, on this device only. */
  evaluation?: CoachEvaluation;
  /** True once the score summary is saved in the member's account. */
  synced?: boolean;
  /** The job goal this answer was practised for (this device only; never sent to the account). */
  goalId?: string;
  /** The interview format (recruiter call, discovery call…), this device only. */
  format?: string;
}

const KEY = "interviewmate.coach.history.v1";
const MAX = 200;

export function newEntryId(): string {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((e) => e && typeof e.id === "string" && typeof e.overall === "number") : [];
  } catch {
    return [];
  }
}

export function saveHistory(list: HistoryEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Storage full or blocked (private mode): practice still works, history is not kept.
  }
}

export function addEntry(entry: HistoryEntry): HistoryEntry[] {
  const list = [entry, ...loadHistory().filter((e) => e.id !== entry.id)].slice(0, MAX);
  saveHistory(list);
  return list;
}

/** Deletes one answer from this device. */
export function deleteEntry(id: string): HistoryEntry[] {
  const list = loadHistory().filter((e) => e.id !== id);
  saveHistory(list);
  return list;
}

/** Removes the link to a deleted job goal; the general practice scores stay. */
export function unlinkGoal(goalId: string): void {
  const list = loadHistory();
  if (!list.some((e) => e.goalId === goalId)) return;
  saveHistory(list.map((e) => (e.goalId === goalId ? { ...e, goalId: undefined } : e)));
}

export function clearHistory(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}

/** Adds account rows that this device doesn't have yet (they come without answer text). */
export function mergeCloud(local: HistoryEntry[], cloud: HistoryEntry[]): HistoryEntry[] {
  const ids = new Set(local.map((e) => e.id));
  const merged = [...local.map((e) => (cloud.some((c) => c.id === e.id) ? { ...e, synced: true } : e)), ...cloud.filter((c) => !ids.has(c.id))];
  return merged.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, MAX);
}

export interface Progress {
  answers: number;
  sessions: number;
  average: number | null;
  recentAverage: number | null;
  previousAverage: number | null;
  trend: "up" | "down" | "flat" | null;
  best: number | null;
  skillAverages: Record<ScoreKey, number> | null;
  strongest: ScoreKey | null;
  weakest: ScoreKey | null;
  byType: { type: QuestionType; count: number; average: number }[];
  /** Last 12 scores, oldest first, for the small chart. */
  recentScores: number[];
}

const avg = (list: number[]) => (list.length ? Math.round(list.reduce((s, n) => s + n, 0) / list.length) : null);

export function progressOf(list: HistoryEntry[]): Progress {
  const sorted = [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const scores = sorted.map((e) => e.overall);
  const days = new Set(sorted.map((e) => e.at.slice(0, 10)));
  const recent = scores.slice(-5);
  const previous = scores.slice(-10, -5);
  const recentAverage = avg(recent);
  const previousAverage = avg(previous);
  let trend: Progress["trend"] = null;
  if (recentAverage !== null && previousAverage !== null) trend = recentAverage - previousAverage >= 4 ? "up" : previousAverage - recentAverage >= 4 ? "down" : "flat";

  let skillAverages: Progress["skillAverages"] = null;
  let strongest: ScoreKey | null = null;
  let weakest: ScoreKey | null = null;
  if (sorted.length) {
    skillAverages = Object.fromEntries(SCORE_KEYS.map((k) => [k, Math.round((sorted.reduce((s, e) => s + (e.scores?.[k] ?? 0), 0) / sorted.length) * 10) / 10])) as Record<ScoreKey, number>;
    const ranked = [...SCORE_KEYS].sort((a, b) => skillAverages![b] - skillAverages![a]);
    strongest = ranked[0];
    weakest = ranked[ranked.length - 1];
  }
  const types = [...new Set(sorted.map((e) => e.type))];
  return {
    answers: sorted.length,
    sessions: days.size,
    average: avg(scores),
    recentAverage,
    previousAverage,
    trend,
    best: scores.length ? Math.max(...scores) : null,
    skillAverages,
    strongest,
    weakest,
    byType: types.map((type) => {
      const list = sorted.filter((e) => e.type === type).map((e) => e.overall);
      return { type, count: list.length, average: avg(list) ?? 0 };
    }),
    recentScores: scores.slice(-12),
  };
}

export interface Recommendation {
  text: string;
  tutorialId?: string;
  practice?: { type: QuestionType };
}

const SKILL_TUTORIAL: Record<ScoreKey, { tutorialId: string; type: QuestionType; text: string }> = {
  relevance: { tutorialId: "prepare", type: "hr", text: "Answer the exact question first, in one sentence, then explain." },
  structure: { tutorialId: "star", type: "behavioral", text: "Use STAR for stories: Situation, Task, Action, Result." },
  clarity: { tutorialId: "communication", type: "intro", text: "Shorter sentences. One idea per sentence." },
  confidence: { tutorialId: "confidence", type: "situational", text: "Say \"I did\" and drop words like \"maybe\" and \"just\"." },
  grammar: { tutorialId: "communication", type: "hr", text: "Read your answer aloud once and fix the words that sound wrong." },
};

/** Personal next steps from the person's own scores. */
export function recommendations(progress: Progress): Recommendation[] {
  if (!progress.answers) {
    return [
      { text: "Start with \"Tell me about yourself\". It's asked in almost every interview.", tutorialId: "tell-me", practice: { type: "intro" } },
      { text: "Learn the STAR method before behavioral questions.", tutorialId: "star" },
    ];
  }
  const out: Recommendation[] = [];
  if (progress.weakest && progress.skillAverages) {
    const w = SKILL_TUTORIAL[progress.weakest];
    out.push({ text: `Your lowest skill is "${SCORE_LABELS[progress.weakest].name}" (${progress.skillAverages[progress.weakest]}/10). ${w.text}`, tutorialId: w.tutorialId, practice: { type: w.type } });
  }
  const practised = new Set(progress.byType.map((t) => t.type));
  const missing = (["intro", "hr", "behavioral", "situational", "technical"] as QuestionType[]).find((t) => !practised.has(t));
  if (missing) out.push({ text: `You haven't practised ${missing === "intro" ? "\"Tell me about yourself\"" : `${missing} questions`} yet. Try two today.`, practice: { type: missing } });
  const lowType = [...progress.byType].filter((t) => t.count >= 2).sort((a, b) => a.average - b.average)[0];
  if (lowType && lowType.average < 70) out.push({ text: `Your ${lowType.type} answers average ${lowType.average}/100. Redo one and use the "better answer" as a guide.`, practice: { type: lowType.type } });
  if (progress.trend === "up") out.push({ text: "Your scores are going up. Try the next difficulty level." });
  if (progress.trend === "down") out.push({ text: "Recent scores dipped. Slow down, plan your answer in three points, then speak." });
  if ((progress.recentAverage ?? 0) >= 80) out.push({ text: "You're scoring well. Practise out loud with the timer to get ready for a real call." });
  return out.slice(0, 3);
}
