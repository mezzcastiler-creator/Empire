// Answers in the live screen: an immediate quick answer from the profile, then (paid tier only) an AI
// improvement in the background. And the quick answer must stay honest: practice is called practice,
// nothing is invented, follow-ups use the question they refer to.
import { describe, expect, it } from "vitest";
import type { CopilotSuggestion, ExtractResult } from "../shared/types";
import { DEMO_PROFILE } from "../src/live/demo";
import { buildLocalPracticeDraft, introLine, profileFacts, skillList } from "../src/live/localCoach";
import { answerProgressively, type QuickAnswer } from "../src/live/useSuggestions";
import type { SuggestionItem } from "../src/components/SuggestionCard";
import { AppError } from "../src/lib/api";

const aiAnswer: CopilotSuggestion = { question: "Q", answer: "AI answer", keyPoints: [], verified: [], unsupported: [], evidence: [], missingEvidence: "", support: "strong", alternative: "" };
const quick = (): QuickAnswer => ({ suggestion: { ...aiAnswer, answer: "Quick answer" }, illustrative: false });

function recorder() {
  const states: Partial<SuggestionItem>[] = [];
  let card: Partial<SuggestionItem> = {};
  return { states, patch: (p: Partial<SuggestionItem>) => { card = { ...card, ...p }; states.push({ ...card }); }, card: () => card };
}

describe("progressive answers", () => {
  it("shows the quick answer at once, labelled as made on the device, when AI is not allowed", async () => {
    const r = recorder();
    await answerProgressively({ quick, ai: null, patch: r.patch, signal: new AbortController().signal });
    expect(r.states).toHaveLength(1);
    expect(r.card().status).toBe("done");
    expect(r.card().localDraft).toBe(true);
    expect(r.card().enhancing).toBe(false);
  });

  it("shows the quick answer first, then replaces it with the AI answer and keeps the quick one", async () => {
    const r = recorder();
    let release!: (s: CopilotSuggestion) => void;
    const pending = answerProgressively({ quick, ai: () => new Promise((res) => (release = res)), patch: r.patch, signal: new AbortController().signal });
    // Before the AI answers, the person already has something to say.
    expect(r.card().suggestion?.answer).toBe("Quick answer");
    expect(r.card().enhancing).toBe(true);
    expect(r.card().localDraft).toBe(true);
    release(aiAnswer);
    await pending;
    expect(r.card().suggestion?.answer).toBe("AI answer");
    expect(r.card().localDraft).toBe(false);
    expect(r.card().enhancing).toBe(false);
    expect(r.card().quickDraft?.answer).toBe("Quick answer");
  });

  it("keeps the quick answer, never relabelled as AI, when the AI is slow", async () => {
    const r = recorder();
    await answerProgressively({ quick, ai: (signal) => new Promise((_, rej) => signal.addEventListener("abort", () => rej(new Error("aborted")))), patch: r.patch, signal: new AbortController().signal, timeoutMs: 20 });
    expect(r.card().suggestion?.answer).toBe("Quick answer");
    expect(r.card().localDraft).toBe(true);
    expect(r.card().enhancing).toBe(false);
    expect(r.card().fallbackNote).toMatch(/15 seconds/);
  });

  it("explains a used-up AI limit and keeps the quick answer", async () => {
    const r = recorder();
    await answerProgressively({ quick, ai: async () => { throw new AppError("limit", "too_many_requests" as never); }, patch: r.patch, signal: new AbortController().signal });
    expect(r.card().localDraft).toBe(true);
    expect(r.card().fallbackNote).toMatch(/limit/);
  });

  it("does nothing more after the card is cancelled (regenerated, cleared or left)", async () => {
    const r = recorder();
    const ac = new AbortController();
    const pending = answerProgressively({ quick, ai: (signal) => new Promise((_, rej) => signal.addEventListener("abort", () => rej(new Error("x")))), patch: r.patch, signal: ac.signal });
    ac.abort();
    await pending;
    expect(r.card().suggestion?.answer).toBe("Quick answer");
    expect(r.states).toHaveLength(1);
  });
});

const PAID: ExtractResult = {
  ...DEMO_PROFILE,
  candidate: {
    ...DEMO_PROFILE.candidate,
    summary: "Virtual assistant with one year of client work.",
    experience: [{ role: "Virtual Assistant", organization: "Harbor Dental Clinic", period: "2025", highlights: ["Managed appointment calendars for two dentists"] }],
  },
};

describe("honest quick answers", () => {
  it("says plainly that a practice-only profile has no paid client experience", () => {
    const d = buildLocalPracticeDraft(DEMO_PROFILE, "Tell me about your previous experience", "english");
    expect(d.answer).toMatch(/don't have paid client experience yet/i);
    expect(d.answer).toMatch(/practice project/i);
    expect(d.keyPoints.join(" ")).toMatch(/practice work, not paid client work/i);
  });

  it("calls real work real work, using the profile's own facts", () => {
    const d = buildLocalPracticeDraft(PAID, "Tell me about your previous experience", "english");
    expect(d.answer).not.toMatch(/paid client experience yet/i);
    expect(d.answer).toMatch(/Harbor Dental Clinic/);
    expect(d.answer).toMatch(/managed appointment calendars/i);
  });

  it("never invents employers, years or results: unknown details stay as [brackets]", () => {
    for (const q of ["How long have you been doing this work", "What are your salary expectations", "Tell me about a mistake you made"]) {
      const d = buildLocalPracticeDraft(DEMO_PROFILE, q, "english");
      expect(d.answer).toMatch(/\[[^\]]+\]/);
      expect(d.answer).not.toMatch(/\b\d+ years\b/);
    }
  });

  it("turns profile lines into sentences a person can say", () => {
    const f = profileFacts(DEMO_PROFILE, "Tell me about your experience with Google Sheets");
    expect(f.practiceOnly).toBe(true);
    expect(f.examples[0]).toMatch(/^In a practice project/);
    expect(f.examples[0]).not.toMatch(/Self-initiated Practice Project at/);
  });

  it("answers a follow-up from the question it refers to", () => {
    const d = buildLocalPracticeDraft(DEMO_PROFILE, "Can you give me an example", "english", "default", { followUpOf: "How do you check product listings for mistakes" });
    expect(d.answer).toMatch(/^Sure\./);
    expect(d.evidence.length).toBeGreaterThan(0);
    expect(d.answer).toMatch(/practice/i);
  });

  it("gives a concrete answer for the owner's regression questions", () => {
    const qs = ["How would you handle a difficult client", "What would you do if you missed a deadline", "Why should we hire you", "What are your strengths", "Tell me about yourself"];
    for (const q of qs) {
      const d = buildLocalPracticeDraft(DEMO_PROFILE, q, "english");
      expect(d.answer.split(" ").length, q).toBeGreaterThan(20);
      expect(d.answer.split(" ").length, q).toBeLessThan(90);
    }
    expect(buildLocalPracticeDraft(DEMO_PROFILE, "What would you do if you missed a deadline", "english").answer).toMatch(/as soon as I know/);
  });
});

describe("natural wording from the profile", () => {
  it("turns a title-case headline into a spoken introduction", () => {
    expect(introLine("Beginner Virtual Assistant · E-commerce Support")).toBe("I'm a beginner virtual assistant, focusing on e-commerce support.");
    expect(introLine("Executive Assistant | Calendar and inbox")).toBe("I'm an executive assistant, focusing on calendar and inbox.");
    expect(introLine("Customer support for online stores")).toBe("I'm focusing on customer support for online stores.");
    expect(introLine("Shopify VA · Amazon Listings")).toBe("I'm a Shopify VA, focusing on Amazon listings.");
    expect(introLine("Not stated")).toContain("[the kind of VA work you do]");
  });
  it("lists skills as a sentence and keeps tool names capitalised", () => {
    expect(skillList(["Google Sheets", "Product data organisation", "Listing quality checks"])).toBe("Google Sheets, product data organisation and listing quality checks");
    expect(skillList(["Canva"])).toBe("Canva");
    expect(skillList([])).toBe("");
  });
});

describe("the right answer for the way people really ask", () => {
  const draft = (q: string) => buildLocalPracticeDraft(DEMO_PROFILE, q, "english").answer;
  it("recognises every common way to ask for an introduction", () => {
    for (const q of ["can you tell me a little about yourself", "tell me a bit about yourself", "so tell us about yourself", "could you introduce yourself", "walk me through your background", "describe yourself"]) {
      expect(draft(q), q).toMatch(/^I'm (a|an|focusing)/);
    }
  });
  it("does not mistake words that only contain a keyword", () => {
    // "approach" contains "app", "template" contains "late", "accurate" contains "rate".
    expect(draft("how would you approach a new product catalogue")).not.toMatch(/I've used|tools I/i);
    expect(draft("how do you keep a listing template accurate")).not.toMatch(/as soon as I know|rate/i);
    expect(draft("what would you do if you were behind schedule")).toMatch(/as soon as I know/);
    expect(draft("which tools do you use")).toMatch(/Google Sheets/);
  });
});
