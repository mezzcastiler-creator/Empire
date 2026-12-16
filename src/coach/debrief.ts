// The automatic debrief after a mock interview: a short report built from the scores of each answer
// in the session, saved on this device and compared with the person's previous report.
// Scores are coaching estimates from the coach's checks; they are not a hiring prediction.

import { SCORE_KEYS, SCORE_LABELS, type CoachQuestion, type Difficulty, type ScoreKey } from "../../shared/coach";
import type { HistoryEntry } from "./history";
import { TUTORIALS } from "./tutorials";
import { FORMAT_LABEL, formatQuestions, nextLevel, type FormatId } from "./formats";

export const DEBRIEF_KEY = "interviewmate.coach.debriefs.v1";
const MAX = 60;

export interface DebriefRecord {
  id: string;
  at: string;
  role: string;
  format: FormatId | "goal";
  difficulty: Difficulty;
  goalId?: string;
  goalTitle?: string;
  answered: number;
  skipped: number;
  overall: number;
  /** Average of each skill, out of 10. */
  scores: Record<ScoreKey, number>;
  /** Clarity, confidence and grammar together, out of 10. */
  communication: number;
  strongest: { question: string; overall: number } | null;
  weakest: { question: string; overall: number } | null;
  missed: string[];
  suggestions: string[];
  lessons: { id: string; title: string }[];
  practise: string[];
  nextSession: { format: FormatId; difficulty: Difficulty; text: string };
  source: "ai" | "quick-check" | "mixed";
  entryIds: string[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

const SKILL_LESSON: Record<ScoreKey, string> = { relevance: "prepare", structure: "star", clarity: "communication", confidence: "confidence", grammar: "communication" };
const SKILL_FORMAT: Record<ScoreKey, FormatId> = { relevance: "hr", structure: "behavioral", clarity: "intro", confidence: "situational", grammar: "hr" };

export function newDebriefId(): string {
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Builds the report for one session. Returns null when nothing was answered. */
export function buildDebrief(entries: HistoryEntry[], meta: { role: string; format: FormatId | "goal"; difficulty: Difficulty; goalId?: string; goalTitle?: string; skipped: number; at?: string }): DebriefRecord | null {
  if (!entries.length) return null;
  const scores = Object.fromEntries(SCORE_KEYS.map((k) => [k, round1(entries.reduce((s, e) => s + (e.scores?.[k] ?? 0), 0) / entries.length)])) as Record<ScoreKey, number>;
  const overall = Math.round(entries.reduce((s, e) => s + e.overall, 0) / entries.length);
  const ranked = [...entries].sort((a, b) => b.overall - a.overall);
  const weakestSkill = [...SCORE_KEYS].sort((a, b) => scores[a] - scores[b])[0];

  const missed: string[] = [];
  for (const e of entries) {
    const ev = e.evaluation;
    if (ev?.star && (e.type === "behavioral" || e.type === "situational")) {
      const gaps = (["situation", "task", "action", "result"] as const).filter((p) => !ev.star![p]);
      if (gaps.includes("result")) missed.push(`No result in your answer to "${e.question}". Say how it turned out.`);
      else if (gaps.length) missed.push(`Your story for "${e.question}" was missing the ${gaps.join(" and ")}.`);
    }
    if (e.answer && e.answer.trim().split(/\s+/).length < 40) missed.push(`Your answer to "${e.question}" was very short. Add one real example.`);
    if (e.answer && (e.type === "technical" || e.type === "behavioral") && !/\d/.test(e.answer)) missed.push(`No specific detail (a number, date or task) in "${e.question}".`);
  }
  const suggestions = [...new Set(entries.flatMap((e) => (e.evaluation?.improve ?? []).slice(0, 1).map((i) => `${i.point} ${i.how}`.trim()).concat(e.evaluation ? [] : e.topTip ? [e.topTip] : [])))].filter(Boolean);
  const lessonIds = [...new Set([SKILL_LESSON[weakestSkill], ...(missed.some((m) => /result|missing/.test(m)) ? ["star"] : [])])];
  const lessons = lessonIds.map((id) => TUTORIALS.find((t) => t.id === id)).filter((t): t is (typeof TUTORIALS)[number] => Boolean(t)).map((t) => ({ id: t.id, title: t.title }));

  const nextDifficulty = nextLevel(meta.difficulty, overall);
  const nextFormat = meta.format === "goal" ? "goal" : SKILL_FORMAT[weakestSkill];
  const practisePool: CoachQuestion[] = nextFormat === "goal" ? [] : formatQuestions(nextFormat, meta.role, nextDifficulty);
  const asked = new Set(entries.map((e) => e.question));
  const practise = practisePool.filter((q) => !asked.has(q.text)).slice(0, 2).map((q) => q.text);
  const nextText = nextDifficulty !== meta.difficulty
    ? `Next time: ${nextDifficulty} level${nextFormat === "goal" ? "" : `, ${FORMAT_LABEL[nextFormat]}`}. ${overall >= 80 ? "You're ready for harder questions." : "Build confidence at an easier level first."}`
    : `Next time: ${nextFormat === "goal" ? "the same job's questions again" : FORMAT_LABEL[nextFormat]}, ${nextDifficulty} level, focusing on ${SCORE_LABELS[weakestSkill].name.toLowerCase()}.`;

  const sources = new Set(entries.map((e) => e.source));
  return {
    id: newDebriefId(),
    at: meta.at ?? new Date().toISOString(),
    role: meta.role.slice(0, 60),
    format: meta.format,
    difficulty: meta.difficulty,
    goalId: meta.goalId,
    goalTitle: meta.goalTitle,
    answered: entries.length,
    skipped: meta.skipped,
    overall,
    scores,
    communication: round1((scores.clarity + scores.confidence + scores.grammar) / 3),
    strongest: ranked[0] ? { question: ranked[0].question, overall: ranked[0].overall } : null,
    weakest: ranked.length > 1 ? { question: ranked[ranked.length - 1].question, overall: ranked[ranked.length - 1].overall } : null,
    missed: [...new Set(missed)].slice(0, 5),
    suggestions: suggestions.slice(0, 4),
    lessons,
    practise,
    nextSession: { format: nextFormat === "goal" ? "mixed" : nextFormat, difficulty: nextDifficulty, text: nextText },
    source: sources.size > 1 ? "mixed" : (entries[0].source as "ai" | "quick-check"),
    entryIds: entries.map((e) => e.id),
  };
}

export interface DebriefComparison {
  previous: DebriefRecord;
  overall: number;
  skills: { key: ScoreKey; change: number }[];
}

/** Compares with the newest earlier report for the same goal (or, without a goal, any earlier report). */
export function compareWithPrevious(current: DebriefRecord, all: DebriefRecord[]): DebriefComparison | null {
  const earlier = all
    .filter((d) => d.id !== current.id && Date.parse(d.at) < Date.parse(current.at) && (current.goalId ? d.goalId === current.goalId : true))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const previous = earlier[0];
  if (!previous) return null;
  return {
    previous,
    overall: current.overall - previous.overall,
    skills: SCORE_KEYS.map((key) => ({ key, change: round1(current.scores[key] - previous.scores[key]) })),
  };
}

export function loadDebriefs(): DebriefRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem(DEBRIEF_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((d) => d && typeof d.id === "string" && typeof d.overall === "number" && d.scores && typeof d.at === "string") : [];
  } catch {
    return [];
  }
}

export function saveDebriefs(list: DebriefRecord[]): void {
  try {
    localStorage.setItem(DEBRIEF_KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Storage full or blocked: the report is still shown, just not kept.
  }
}

export function addDebrief(record: DebriefRecord): DebriefRecord[] {
  const list = [record, ...loadDebriefs().filter((d) => d.id !== record.id)].slice(0, MAX);
  saveDebriefs(list);
  return list;
}

export function deleteDebrief(id: string): DebriefRecord[] {
  const list = loadDebriefs().filter((d) => d.id !== id);
  saveDebriefs(list);
  return list;
}
