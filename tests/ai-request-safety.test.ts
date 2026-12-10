import { describe, expect, it } from "vitest";
import { LatestAiRequest, recentHistory, SUPERSEDED_NOTE } from "../src/live/useSuggestions";
import type { SuggestionItem } from "../src/components/SuggestionCard";
import { buildCopilotPrompt, canUseFreeTierCopilot, validateCopilotRequest, validHistory } from "../netlify/lib/copilot";
import { DEMO_PROFILE } from "../src/live/demo";
import { DEMO_FREE_QUESTIONS } from "../shared/demo-profile";
import { COMMUNITY_PROFILE } from "./fixtures/community-profile";

describe("one AI request at a time", () => {
  it("aborts the older request when a newer question starts, and names it", () => {
    const q = new LatestAiRequest();
    const a = new AbortController();
    const b = new AbortController();
    expect(q.start("q1", a)).toEqual([]);
    expect(q.start("q2", b)).toEqual(["q1"]);
    expect(a.signal.aborted).toBe(true);
    expect(b.signal.aborted).toBe(false);
    expect(q.isRunning("q1")).toBe(false);
    expect(q.isRunning("q2")).toBe(true);
  });

  it("a regenerate replaces the same card's request without reporting it as superseded", () => {
    const q = new LatestAiRequest();
    const first = new AbortController();
    const again = new AbortController();
    q.start("q1", first);
    expect(q.start("q1", again)).toEqual([]);
    expect(first.signal.aborted).toBe(true);
    // The older run finishing late must not forget the newer one…
    q.finish("q1", first);
    expect(q.isRunning("q1")).toBe(true);
    // …so a third question still stops it.
    const third = new AbortController();
    expect(q.start("q2", third)).toEqual(["q1"]);
    expect(again.signal.aborted).toBe(true);
  });

  it("clear stops everything", () => {
    const q = new LatestAiRequest();
    const a = new AbortController();
    q.start("q1", a);
    q.clear();
    expect(a.signal.aborted).toBe(true);
    expect(q.isRunning("q1")).toBe(false);
  });

  it("explains on the older card why the AI stopped", () => {
    expect(SUPERSEDED_NOTE).toMatch(/newer question/);
    expect(SUPERSEDED_NOTE).toMatch(/quick answer/);
  });
});

const item = (id: string, question: string, evidence: string[] = []): SuggestionItem => ({
  id,
  question,
  status: "done",
  suggestion: { question, answer: "x", keyPoints: [], evidence, missingEvidence: "", support: "strong", claims: [], unsupported: [] } as unknown as SuggestionItem["suggestion"],
});

describe("conversation history sent with an answer request", () => {
  it("sends up to three earlier questions, oldest first, with the example each answer used", () => {
    const items = [item("q5", "Newest"), item("q4", "Four", ["Line D"]), item("q3", "Three", ["Line C"]), item("q2", "Two", ["Line B"]), item("q1", "One", ["Line A"])];
    expect(recentHistory(items, "q5")).toEqual([
      { question: "Two", example: "Line B" },
      { question: "Three", example: "Line C" },
      { question: "Four", example: "Line D" },
    ]);
  });

  it("skips cards that have no answer yet", () => {
    const pending: SuggestionItem = { id: "p", question: "Pending", status: "loading" };
    expect(recentHistory([item("now", "Now"), pending, item("a", "Answered", ["L"])], "now")).toEqual([{ question: "Answered", example: "L" }]);
  });

  it("the server keeps only three clipped, well-formed entries", () => {
    const long = "x".repeat(900);
    const h = validHistory([{ question: "dropped, too old" }, { question: "ok one" }, { question: "no" }, { question: long, example: long }, "junk", { question: 42 }]);
    expect(h).toEqual([{ question: "x".repeat(300), example: "x".repeat(240) }]);
    expect(validHistory("not a list")).toEqual([]);
    expect(validHistory([{ question: "Tell me about you", example: 7 }])).toEqual([{ question: "Tell me about you", example: undefined }]);
  });

  it("puts earlier questions in the prompt so the answer picks a different example", () => {
    const r = validateCopilotRequest({ question: "Tell me about a challenge you faced.", language: "english", profile: COMMUNITY_PROFILE, history: [{ question: "Tell me about yourself", example: "Managed a 12,000-member Discord" }] });
    if (!r.ok) throw new Error(r.error);
    const { system, user } = buildCopilotPrompt(r.value);
    expect(user).toContain("EARLIER QUESTIONS");
    expect(user).toContain("Tell me about yourself");
    expect(user).toContain("Managed a 12,000-member Discord");
    expect(system).toMatch(/EARLIER QUESTIONS/);
  });

  it("the free tier never accepts history (it must stay the fixed fictional demo)", () => {
    const ok = validateCopilotRequest({ question: DEMO_FREE_QUESTIONS[0], language: "english", profile: DEMO_PROFILE, demoMode: true });
    const withHistory = validateCopilotRequest({ question: DEMO_FREE_QUESTIONS[0], language: "english", profile: DEMO_PROFILE, demoMode: true, history: [{ question: "Tell me about yourself" }] });
    if (!ok.ok || !withHistory.ok) throw new Error("invalid");
    expect(canUseFreeTierCopilot(ok.value)).toBe(true);
    expect(canUseFreeTierCopilot(withHistory.value)).toBe(false);
  });
});
