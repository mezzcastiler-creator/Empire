import { afterEach, describe, expect, it, vi } from "vitest";
import { requestAnswer } from "../src/live/useSuggestions";
import { AppError } from "../src/lib/api";
import type { CopilotSuggestion } from "../shared/types";

const answer = { question: "q", answer: "a" } as unknown as CopilotSuggestion;
const online = () => true;

afterEach(() => vi.useRealTimers());

describe("live answer requests", () => {
  it("returns the AI answer on the first try", async () => {
    const call = vi.fn().mockResolvedValue(answer);
    const out = await requestAnswer(call, { signal: new AbortController().signal, isOnline: online });
    expect(out).toEqual({ kind: "ai", suggestion: answer, attempts: 1 });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("shows a local draft right after a timeout and never retries (no second AI charge)", async () => {
    vi.useFakeTimers();
    const call = vi.fn((signal: AbortSignal) => new Promise<CopilotSuggestion>((_, reject) => signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))));
    const p = requestAnswer(call, { signal: new AbortController().signal, isOnline: online, timeoutMs: 15000 });
    await vi.advanceTimersByTimeAsync(15001);
    const out = await p;
    expect(out).toMatchObject({ kind: "local", reason: "timeout", attempts: 1 });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("retries once only when the connection failed fast (the request never reached the AI)", async () => {
    vi.useFakeTimers();
    const call = vi.fn().mockRejectedValueOnce(new AppError("Couldn't reach the server.", "network")).mockResolvedValueOnce(answer);
    const onRetry = vi.fn();
    const p = requestAnswer(call, { signal: new AbortController().signal, isOnline: online, onRetry });
    await vi.advanceTimersByTimeAsync(700);
    expect(await p).toEqual({ kind: "ai", suggestion: answer, attempts: 2 });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("does not retry a server-side AI failure; it falls back to a local draft", async () => {
    const call = vi.fn().mockRejectedValue(new AppError("The AI service is unavailable.", "provider_error"));
    const out = await requestAnswer(call, { signal: new AbortController().signal, isOnline: online });
    expect(out).toMatchObject({ kind: "local", reason: "provider_error", attempts: 1 });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("goes straight to a local draft when the phone is offline", async () => {
    const call = vi.fn();
    const out = await requestAnswer(call, { signal: new AbortController().signal, isOnline: () => false });
    expect(out).toMatchObject({ kind: "local", reason: "offline" });
    expect(call).not.toHaveBeenCalled();
  });

  it("uses the illustrative example when the AI isn't configured and one exists", async () => {
    const call = vi.fn().mockRejectedValue(new AppError("Not configured", "not_configured"));
    expect(await requestAnswer(call, { signal: new AbortController().signal, isOnline: online, hasIllustrative: true })).toMatchObject({ kind: "illustrative" });
  });

  it("reports cancelled, and nothing else, when the user leaves or regenerates mid-request", async () => {
    const outer = new AbortController();
    const call = vi.fn((signal: AbortSignal) => new Promise<CopilotSuggestion>((_, reject) => signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))));
    const p = requestAnswer(call, { signal: outer.signal, isOnline: online });
    outer.abort();
    expect(await p).toEqual({ kind: "cancelled" });
  });

  it("shows an error card for an unexpected failure, so the user can tap Regenerate", async () => {
    const call = vi.fn().mockRejectedValue(new AppError("Bad request", "bad_request"));
    expect(await requestAnswer(call, { signal: new AbortController().signal, isOnline: online })).toMatchObject({ kind: "error", message: "Bad request" });
  });
});
