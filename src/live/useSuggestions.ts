import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeSuggestion } from "../../shared/copilot";
import type { AnswerStyle, CopilotSuggestion, ExtractResult, Language } from "../../shared/types";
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
  timeout: "The AI took longer than 15 seconds, so this draft was made on your phone from your profile. Tap Regenerate to try the AI again.",
  network: "The AI couldn't be reached, so this draft was made on your phone from your profile.",
  offline: "You're offline, so this draft was made on your phone from your profile.",
  rate_limited: "The AI is busy right now, so this draft was made on your phone from your profile.",
  too_many_requests: "You've reached the AI limit for now, so this draft was made on your phone from your profile.",
  provider_error: "The AI service had a problem, so this draft was made on your phone from your profile.",
  subscription_required: "Live AI answers need an active Pro plan. This draft was made on your phone from your profile.",
};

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

/**
 * Requests live answers and keeps a newest-first list.
 * - Duplicate questions within 45 s reuse the existing card (no second AI call).
 * - Each request times out after 15 s and then shows a local draft at once (see requestAnswer).
 * - Leaving the screen cancels every request in flight.
 * - Falls back to a labelled illustrative example only when one is supplied and the AI isn't configured.
 */
export function useSuggestions(profile: ExtractResult, language: Language, demoMode = false, aiTier: "loading" | "free" | "paid" | "unknown" = "unknown") {
  const [items, setItems] = useState<SuggestionItem[]>([]);
  const itemsRef = useRef<SuggestionItem[]>([]);
  itemsRef.current = items;
  const ctrl = useRef(new Map<string, AbortController>());
  const meta = useRef(new Map<string, { context?: string; illustrative?: IllustrativeRaw }>());
  const dedupe = useRef(new RequestDeduper());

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
      const started = performance.now();
      patch(id, { status: "loading", startedAt: Date.now(), error: undefined, suggestion: undefined, clientMs: undefined, illustrative: false, localDraft: false, fallbackNote: undefined, retrying: false, style });
      if (aiTier !== "paid") {
        if (m.illustrative && style === "default") {
          patch(id, { status: "done", suggestion: normalizeSuggestion(m.illustrative, profile, question), illustrative: true, localDraft: false, clientMs: Math.round(performance.now() - started) });
        } else {
          patch(id, { status: "done", suggestion: buildLocalPracticeDraft(profile, question, language, style), localDraft: true, illustrative: false, clientMs: Math.round(performance.now() - started) });
        }
        return;
      }
      const ac = new AbortController();
      ctrl.current.set(id, ac);
      const outcome = await requestAnswer(
        (signal) => suggest({ question, language, profile, context: demoMode ? undefined : m.context, demoMode, style }, signal),
        { signal: ac.signal, hasIllustrative: Boolean(m.illustrative) && style === "default", onRetry: () => patch(id, { retrying: true }) },
      );
      if (ctrl.current.get(id) === ac) ctrl.current.delete(id);
      const clientMs = Math.round(performance.now() - started);
      if (outcome.kind === "cancelled") return; // regenerated, cleared or left the screen
      if (outcome.kind === "ai") {
        patch(id, { status: "done", suggestion: outcome.suggestion, clientMs, attempts: outcome.attempts, retrying: false });
      } else if (outcome.kind === "illustrative" && m.illustrative) {
        patch(id, { status: "done", suggestion: normalizeSuggestion(m.illustrative, profile, question), illustrative: true, localDraft: false, retrying: false });
      } else if (outcome.kind === "local" || outcome.kind === "illustrative") {
        const note = outcome.kind === "local" ? outcome.note : undefined;
        patch(id, { status: "done", suggestion: buildLocalPracticeDraft(profile, question, language, style), localDraft: true, illustrative: false, retrying: false, clientMs, fallbackNote: note });
      } else {
        patch(id, { status: "error", error: outcome.message, retrying: false });
        dedupe.current.forget(id); // let the same question be asked again
      }
    },
    [language, profile, demoMode, aiTier],
  );

  /** Returns the id of the card for this question; reuses an existing card for duplicates. */
  const ask = useCallback(
    (question: string, opts: { context?: string; illustrative?: IllustrativeRaw; force?: boolean } = {}) => {
      const existing = opts.force ? null : dedupe.current.find(question);
      if (existing && itemsRef.current.some((i) => i.id === existing)) {
        patch(existing, { duplicateHits: (itemsRef.current.find((i) => i.id === existing)?.duplicateHits ?? 0) + 1 });
        return existing;
      }
      const id = crypto.randomUUID();
      meta.current.set(id, { context: opts.context, illustrative: opts.illustrative });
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
    meta.current.clear();
    dedupe.current.clear();
    setItems([]);
  }, []);

  return { items, ask, regenerate, clear };
}
