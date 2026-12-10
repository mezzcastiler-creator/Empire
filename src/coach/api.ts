// Browser side of the AI coach. Contact details are removed before anything is sent.

import { redact, totalRedactions } from "../lib/redact";
import type { CoachEvaluation, CoachLanguage, CoachQuestion, Difficulty, QuestionType } from "../../shared/coach";

export type CoachError = { code: string; message: string };
type Result<T> = { ok: true; value: T } | { ok: false; error: CoachError };

const TIMEOUT_MS = 35000;

async function call<T>(body: Record<string, unknown>, pick: (data: Record<string, unknown>) => T | null, signal?: AbortSignal): Promise<Result<T>> {
  const timeout = AbortSignal.timeout ? AbortSignal.timeout(TIMEOUT_MS) : undefined;
  const combined = signal && timeout && "any" in AbortSignal ? AbortSignal.any([signal, timeout]) : signal ?? timeout;
  try {
    const response = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: combined });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const fallback = response.status === 404 ? "The AI coach isn't available on this version of the site." : "The AI coach couldn't answer right now.";
      return { ok: false, error: { code: typeof data.code === "string" ? data.code : `http_${response.status}`, message: typeof data.error === "string" ? data.error : fallback } };
    }
    const value = pick(data);
    return value ? { ok: true, value } : { ok: false, error: { code: "provider_error", message: "The AI coach returned something we couldn't read. Please try again." } };
  } catch (err) {
    const name = (err as Error)?.name;
    if (name === "AbortError" && signal?.aborted) return { ok: false, error: { code: "cancelled", message: "Cancelled." } };
    if (name === "TimeoutError" || name === "AbortError") return { ok: false, error: { code: "timeout", message: "The AI coach took too long. Please try again." } };
    return { ok: false, error: { code: "offline", message: "We couldn't reach the server. Check your internet connection." } };
  }
}

export async function fetchAiQuestions(input: { role: string; type: QuestionType; difficulty: Difficulty; count: number; avoid: string[]; language: CoachLanguage }, signal?: AbortSignal): Promise<Result<CoachQuestion[]>> {
  return call({ action: "questions", ...input, freeTierNotice: true }, (data) => {
    const list = Array.isArray(data.questions) ? (data.questions as { text?: unknown; lookFor?: unknown }[]) : [];
    const questions = list
      .filter((q) => typeof q.text === "string")
      .map((q, i) => ({ id: `ai-${Date.now().toString(36)}-${i}`, text: String(q.text), lookFor: typeof q.lookFor === "string" ? q.lookFor : "", type: input.type, difficulty: input.difficulty, role: input.role, source: "ai" as const }));
    return questions.length ? questions : null;
  }, signal);
}

/** Removes emails, phone numbers, IDs and links from the answer, and says how many were removed. */
export function cleanAnswer(answer: string): { text: string; removed: number } {
  const result = redact(answer);
  return { text: result.text, removed: totalRedactions(result.counts) };
}

export async function fetchAiFeedback(input: { role: string; type: QuestionType; difficulty: Difficulty; question: string; answer: string; language: CoachLanguage }, signal?: AbortSignal): Promise<Result<CoachEvaluation>> {
  return call({ action: "evaluate", ...input, freeTierNotice: true }, (data) => {
    const evaluation = data.evaluation as CoachEvaluation | undefined;
    return evaluation && typeof evaluation.overall === "number" && evaluation.scores ? { ...evaluation, source: "ai" } : null;
  }, signal);
}

/** Errors where the quick check is a fair stand-in (the AI is unavailable, not the answer). */
export function quickCheckFits(code: string): boolean {
  return !["bad_request", "cancelled", "privacy_restricted"].includes(code);
}
