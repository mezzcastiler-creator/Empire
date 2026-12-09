import { useCallback, useRef, useState } from "react";
import { normalizeSuggestion } from "../../shared/copilot";
import type { AnswerStyle, ExtractResult, Language } from "../../shared/types";
import { AppError, suggest } from "../lib/api";
import type { SuggestionItem } from "../components/SuggestionCard";
import type { IllustrativeRaw } from "./demo";
import { RequestDeduper } from "./dedupe";
import { buildLocalPracticeDraft } from "./localCoach";

export const CLIENT_TIMEOUT_MS = 15000;

const transient = (err: unknown) => err instanceof AppError && (err.code === "network" || err.code === "provider_error" || err.code === "timeout");

/**
 * Requests live answers and keeps a newest-first list.
 * - Duplicate questions within 45 s reuse the existing card (no second AI call).
 * - Each request times out after 15 s; transient failures are retried once automatically.
 * - Falls back to a labelled illustrative example only when one is supplied and the AI isn't configured.
 */
export function useSuggestions(profile: ExtractResult, language: Language, demoMode = false, aiTier: "loading" | "free" | "paid" | "unknown" = "unknown") {
  const [items, setItems] = useState<SuggestionItem[]>([]);
  const itemsRef = useRef<SuggestionItem[]>([]);
  itemsRef.current = items;
  const ctrl = useRef(new Map<string, AbortController>());
  const meta = useRef(new Map<string, { context?: string; illustrative?: IllustrativeRaw }>());
  const dedupe = useRef(new RequestDeduper());

  const patch = (id: string, p: Partial<SuggestionItem>) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...p } : it)));

  const run = useCallback(
    async (id: string, question: string, style: AnswerStyle = "default") => {
      ctrl.current.get(id)?.abort();
      const m = meta.current.get(id) ?? {};
      const started = performance.now();
      patch(id, { status: "loading", startedAt: Date.now(), error: undefined, suggestion: undefined, clientMs: undefined, illustrative: false, localDraft: false, style });
      if (aiTier !== "paid") {
        if (m.illustrative && style === "default") {
          patch(id, { status: "done", suggestion: normalizeSuggestion(m.illustrative, profile, question), illustrative: true, localDraft: false, clientMs: Math.round(performance.now() - started) });
        } else {
          patch(id, { status: "done", suggestion: buildLocalPracticeDraft(profile, question, language, style), localDraft: true, illustrative: false, clientMs: Math.round(performance.now() - started) });
        }
        return;
      }
      for (let attempt = 1; attempt <= 2; attempt++) {
        const ac = new AbortController();
        ctrl.current.set(id, ac);
        let timedOut = false;
        const timer = window.setTimeout(() => {
          timedOut = true;
          ac.abort();
        }, CLIENT_TIMEOUT_MS);
        try {
          const s = await suggest({ question, language, profile, context: demoMode ? undefined : m.context, demoMode, style }, ac.signal);
          patch(id, { status: "done", suggestion: s, clientMs: Math.round(performance.now() - started), attempts: attempt });
          return;
        } catch (err) {
          if ((err as Error)?.name === "AbortError" && !timedOut) return; // cancelled by the user
          if (attempt === 1 && (timedOut || transient(err))) {
            patch(id, { retrying: true });
            continue;
          }
          const notConfigured = err instanceof AppError && err.code === "not_configured";
          const safeLocalFallback = err instanceof AppError && ["not_configured", "privacy_restricted", "subscription_required", "rate_limited", "provider_error", "timeout", "too_many_requests"].includes(err.code);
          if (notConfigured && m.illustrative && style === "default") {
            patch(id, { status: "done", suggestion: normalizeSuggestion(m.illustrative, profile, question), illustrative: true, localDraft: false, retrying: false });
          } else if (safeLocalFallback || timedOut) {
            patch(id, { status: "done", suggestion: buildLocalPracticeDraft(profile, question, language, style), localDraft: true, illustrative: false, retrying: false, clientMs: Math.round(performance.now() - started) });
          } else {
            const message = err instanceof AppError ? err.message : "Something went wrong. Tap Regenerate.";
            patch(id, { status: "error", error: message, retrying: false });
            dedupe.current.forget(id); // let the same question be asked again
          }
          return;
        } finally {
          window.clearTimeout(timer);
          if (ctrl.current.get(id) === ac) ctrl.current.delete(id);
        }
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
