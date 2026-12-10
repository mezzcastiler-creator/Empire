import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeSuggestion } from "../../shared/copilot";
import type { AnswerStyle, CopilotHistoryItem, CopilotSuggestion, ExtractResult, Language } from "../../shared/types";
import type { FocusKind } from "../lib/resumeQuestions";
import { AppError, suggest } from "../lib/api";
import type { SuggestionItem } from "../components/SuggestionCard";
import type { IllustrativeRaw } from "./demo";
import { RequestDeduper } from "./dedupe";
import { buildLocalPracticeDraft } from "./localCoach";

export const CLIENT_TIMEOUT_MS = 15000;
/** A connection failure faster than this never reached the AI, so one retry can't cause a second charge. */
const FAST_FAILURE_MS = 4000;
const RETRY_DELAY_MS = 600;

/** Server answers where a local draft from the profile is the safe, useful fallback. */
const LOCAL_FALLBACK_CODES = new Set(["not_configured", "privacy_restricted", "subscription_required", "rate_limited", "provider_error", "timeout", "too_many_requests", "network"]);

const FALLBACK_NOTE: Record<string, string> = {
  timeout: "The AI took longer than 15 seconds, so the quick answer from your profile stays. Tap Regenerate to try the AI again.",
  network: "The AI couldn't be reached, so the quick answer from your profile stays.",
  offline: "You're offline, so the quick answer was made on this device from your profile.",
  rate_limited: "The AI is busy right now, so the quick answer from your profile stays.",
  too_many_requests: "You've reached today's AI limit, so the quick answer from your profile stays. The AI resets at 8 AM Philippine time.",
  provider_error: "The AI service had a problem, so the quick answer from your profile stays.",
  subscription_required: "AI-enhanced live answers need an active Pro plan. The quick answer was made on this device from your profile.",
  not_configured: "AI enhancement isn't switched on for this site, so the quick answer was made on this device from your profile.",
  privacy_restricted: "Your profile is never sent to the free AI tier, so the quick answer was made on this device.",
};

/** Shown on an older card when a newer question takes over the single AI request. */
export const SUPERSEDED_NOTE = "A newer question came in, so the AI stopped improving this one. The quick answer from your profile stays; tap Regenerate to ask the AI again.";

interface Meta {
  context?: string;
  illustrative?: IllustrativeRaw;
  followUpOf?: string;
  focus?: string[];
  focusKind?: FocusKind;
}

/**
 * Keeps at most one AI request running: starting a new one aborts the others and returns their ids, so their cards
 * can say why the AI stopped. A run only removes itself if it is still the current one (a regenerate of the same
 * card replaces its controller, and the older run finishing must not forget the newer one).
 */
export class LatestAiRequest {
  private running = new Map<string, AbortController>();

  start(id: string, ac: AbortController): string[] {
    const superseded: string[] = [];
    for (const [other, c] of this.running) {
      if (other !== id) superseded.push(other);
      if (c !== ac) c.abort();
    }
    this.running.clear();
    this.running.set(id, ac);
    return superseded;
  }

  finish(id: string, ac: AbortController): void {
    if (this.running.get(id) === ac) this.running.delete(id);
  }

  isRunning(id: string): boolean {
    return this.running.has(id);
  }

  clear(): void {
    for (const c of this.running.values()) c.abort();
    this.running.clear();
  }
}

/** The last few questions and the example each answer used, newest last, so answers don't repeat themselves. */
export function recentHistory(items: SuggestionItem[], excludeId: string, max = 3): CopilotHistoryItem[] {
  return items
    .filter((it) => it.id !== excludeId && it.suggestion)
    .slice(0, max)
    .reverse()
    .map((it) => ({ question: it.question.slice(0, 300), example: it.suggestion?.evidence[0]?.slice(0, 240) }));
}

export type AnswerOutcome =
  | { kind: "ai"; suggestion: CopilotSuggestion; attempts: number }
  | { kind: "illustrative"; attempts: number }
  | { kind: "local"; reason: string; note?: string; attempts: number }
  | { kind: "error"; message: string; attempts: number }
  | { kind: "cancelled" };

export interface RequestOptions {
  /** Aborted when the user regenerates, clears or leaves the screen. */
  signal: AbortSignal;
  timeoutMs?: number;
  hasIllustrative?: boolean;
  isOnline?: () => boolean;
  now?: () => number;
  onRetry?: () => void;
}

/**
 * One live answer request with a hard time limit.
 * - A timeout goes straight to a local draft: no retry, because the server may already have called the AI.
 * - Only a fast connection failure (the request never reached the server) is retried, once.
 * - Cancelling (regenerate, clear, leaving the screen) stops everything and reports "cancelled".
 */
export async function requestAnswer(call: (signal: AbortSignal) => Promise<CopilotSuggestion>, opts: RequestOptions): Promise<AnswerOutcome> {
  const now = opts.now ?? (() => Date.now());
  const online = opts.isOnline ?? (() => (typeof navigator === "undefined" ? true : navigator.onLine !== false));
  if (!online()) return { kind: "local", reason: "offline", note: FALLBACK_NOTE.offline, attempts: 0 };
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (opts.signal.aborted) return { kind: "cancelled" };
    const ac = new AbortController();
    const relay = () => ac.abort();
    opts.signal.addEventListener("abort", relay, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ac.abort();
    }, opts.timeoutMs ?? CLIENT_TIMEOUT_MS);
    const t0 = now();
    try {
      const suggestion = await call(ac.signal);
      if (opts.signal.aborted) return { kind: "cancelled" };
      return { kind: "ai", suggestion, attempts: attempt };
    } catch (err) {
      if (opts.signal.aborted) return { kind: "cancelled" };
      if (timedOut) return { kind: "local", reason: "timeout", note: FALLBACK_NOTE.timeout, attempts: attempt };
      const code = err instanceof AppError ? err.code : "unknown";
      if (attempt === 1 && code === "network" && now() - t0 < FAST_FAILURE_MS && online()) {
        opts.onRetry?.();
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        continue;
      }
      if (code === "not_configured" && opts.hasIllustrative) return { kind: "illustrative", attempts: attempt };
      if (LOCAL_FALLBACK_CODES.has(code)) return { kind: "local", reason: code, note: FALLBACK_NOTE[code], attempts: attempt };
      return { kind: "error", message: err instanceof AppError ? err.message : "Something went wrong. Tap Regenerate.", attempts: attempt };
    } finally {
      clearTimeout(timer);
      opts.signal.removeEventListener("abort", relay);
    }
  }
  return { kind: "local", reason: "network", note: FALLBACK_NOTE.network, attempts: 2 };
}

export interface QuickAnswer {
  suggestion: CopilotSuggestion;
  /** A hand-written example for the fictional demo, not made from the person's profile. */
  illustrative: boolean;
}

export interface ProgressiveDeps {
  /** Builds the immediate answer on the device (a few milliseconds). */
  quick: () => QuickAnswer;
  /** The AI request, or null when this person's plan and the site's AI settings don't allow one. */
  ai: ((signal: AbortSignal) => Promise<CopilotSuggestion>) | null;
  patch: (p: Partial<SuggestionItem>) => void;
  signal: AbortSignal;
  timeoutMs?: number;
  now?: () => number;
  isOnline?: () => boolean;
}

/**
 * Shows an answer at once, then improves it:
 *  1. the quick answer from the profile appears immediately, clearly labelled as made on the device;
 *  2. if AI is allowed, the AI request runs in the background ("Improving with AI…");
 *  3. a real AI answer replaces the quick one (which stays one tap away); if the AI fails or is slow,
 *     the quick answer simply stays, with a note saying why. Nothing is ever labelled AI that wasn't.
 */
export async function answerProgressively(deps: ProgressiveDeps): Promise<void> {
  const now = deps.now ?? (() => Date.now());
  const t0 = now();
  const quick = deps.quick();
  deps.patch({
    status: "done",
    suggestion: quick.suggestion,
    localDraft: !quick.illustrative,
    illustrative: quick.illustrative,
    enhancing: Boolean(deps.ai),
    quickDraft: undefined,
    clientMs: Math.round(now() - t0),
  });
  if (!deps.ai) return;
  const outcome = await requestAnswer(deps.ai, { signal: deps.signal, timeoutMs: deps.timeoutMs, now: deps.now, isOnline: deps.isOnline, onRetry: () => deps.patch({ retrying: true }) });
  if (outcome.kind === "cancelled") return; // regenerated, cleared or left the screen
  const aiMs = Math.round(now() - t0);
  if (outcome.kind === "ai") {
    deps.patch({ suggestion: outcome.suggestion, localDraft: false, illustrative: false, enhancing: false, retrying: false, quickDraft: quick.suggestion, clientMs: aiMs, attempts: outcome.attempts });
  } else if (outcome.kind === "local") {
    deps.patch({ enhancing: false, retrying: false, fallbackNote: outcome.note ?? FALLBACK_NOTE.network });
  } else if (outcome.kind === "illustrative") {
    deps.patch({ enhancing: false, retrying: false });
  } else {
    deps.patch({ enhancing: false, retrying: false, fallbackNote: `${outcome.message} The quick answer from your profile is still shown.` });
  }
}

/**
 * Requests live answers and keeps a newest-first list.
 * - Duplicate questions within 45 s reuse the existing card (no second AI call).
 * - Every question gets a quick answer from the profile at once; on the paid tier the AI then improves it
 *   in the background (see answerProgressively). The AI request still has a 15 s limit.
 * - Leaving the screen cancels every request in flight.
 * - Falls back to a labelled illustrative example only when one is supplied and the AI isn't configured.
 */
export function useSuggestions(profile: ExtractResult, language: Language, demoMode = false, aiTier: "loading" | "free" | "paid" | "unknown" = "unknown") {
  const [items, setItems] = useState<SuggestionItem[]>([]);
  const itemsRef = useRef<SuggestionItem[]>([]);
  itemsRef.current = items;
  const ctrl = useRef(new Map<string, AbortController>());
  const meta = useRef(new Map<string, Meta>());
  const dedupe = useRef(new RequestDeduper());
  // Cards whose AI improvement is still running. Only one runs at a time: a newer question takes over.
  const aiRequest = useRef(new LatestAiRequest());

  // Leaving the screen cancels every request in flight, so no answer arrives after exit.
  useEffect(() => {
    const live = ctrl.current;
    return () => {
      live.forEach((c) => c.abort());
      live.clear();
    };
  }, []);

  const patch = (id: string, p: Partial<SuggestionItem>) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...p } : it)));

  const run = useCallback(
    async (id: string, question: string, style: AnswerStyle = "default") => {
      ctrl.current.get(id)?.abort();
      const m = meta.current.get(id) ?? {};
      patch(id, { status: "loading", startedAt: Date.now(), error: undefined, suggestion: undefined, clientMs: undefined, illustrative: false, localDraft: false, fallbackNote: undefined, retrying: false, enhancing: false, quickDraft: undefined, style, followUpOf: m.followUpOf });
      const ac = new AbortController();
      ctrl.current.set(id, ac);
      // Personalised AI answers only on the paid tier (the free tier never receives a real profile).
      const aiQuestion = m.followUpOf ? `${question} (follow-up to: "${m.followUpOf}")`.slice(0, 600) : question;
      const useAi = aiTier === "paid";
      if (useAi) {
        // One AI request at a time: the newest question wins, older cards keep their quick answer.
        for (const other of aiRequest.current.start(id, ac)) {
          ctrl.current.delete(other);
          patch(other, { enhancing: false, retrying: false, fallbackNote: SUPERSEDED_NOTE });
        }
      }
      const earlier = itemsRef.current.filter((it) => it.id !== id).slice(0, 2);
      const avoid = earlier.map((it) => it.suggestion?.evidence[0]).filter((x): x is string => Boolean(x));
      const history = demoMode ? undefined : recentHistory(itemsRef.current, id);
      await answerProgressively({
        signal: ac.signal,
        patch: (p) => {
          if (!ac.signal.aborted) patch(id, p);
        },
        quick: () =>
          m.illustrative && style === "default" && !m.followUpOf
            ? { suggestion: normalizeSuggestion(m.illustrative, profile, question), illustrative: true }
            : { suggestion: buildLocalPracticeDraft(profile, question, language, style, { followUpOf: m.followUpOf, focus: m.focus, focusKind: m.focusKind, avoid }), illustrative: false },
        ai: useAi ? (signal) => suggest({ question: aiQuestion, language, profile, context: demoMode ? undefined : m.context, demoMode, style, history: history?.length ? history : undefined }, signal) : null,
      });
      aiRequest.current.finish(id, ac);
      if (ctrl.current.get(id) === ac) ctrl.current.delete(id);
    },
    [language, profile, demoMode, aiTier],
  );

  /** Returns the id of the card for this question; reuses an existing card for duplicates. */
  const ask = useCallback(
    (question: string, opts: { context?: string; illustrative?: IllustrativeRaw; force?: boolean; followUpOf?: string; focus?: string[]; focusKind?: FocusKind } = {}) => {
      const existing = opts.force ? null : dedupe.current.find(question);
      if (existing && itemsRef.current.some((i) => i.id === existing)) {
        patch(existing, { duplicateHits: (itemsRef.current.find((i) => i.id === existing)?.duplicateHits ?? 0) + 1 });
        return existing;
      }
      const id = crypto.randomUUID();
      meta.current.set(id, { context: opts.context, illustrative: opts.illustrative, followUpOf: opts.followUpOf, focus: opts.focus, focusKind: opts.focusKind });
      dedupe.current.add(question, id);
      setItems((list) => [{ id, question, status: "loading" as const, startedAt: Date.now() }, ...list].slice(0, 20));
      run(id, question);
      return id;
    },
    [run],
  );

  /** Re-asks the AI for the same question, optionally as a shorter or simpler version. */
  const regenerate = useCallback(
    (id: string, style: AnswerStyle = "default") => {
      const it = itemsRef.current.find((x) => x.id === id);
      if (it) run(id, it.question, style);
    },
    [run],
  );

  const clear = useCallback(() => {
    ctrl.current.forEach((c) => c.abort());
    ctrl.current.clear();
    aiRequest.current.clear();
    meta.current.clear();
    dedupe.current.clear();
    setItems([]);
  }, []);

  return { items, ask, regenerate, clear };
}
