import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildEvaluatePrompt, buildQuestionsPrompt, evaluateCoachAnswer, generateCoachQuestions, normalizeEvaluation,
  normalizeQuestions, validateCoachRequest,
} from "../netlify/lib/coach";
import { overallFromScores, quoteInAnswer, scoreBand } from "../shared/coach";
import type { GenerateLike } from "../netlify/lib/copilot";

const ANSWER = "Last month my client had forty unread emails every morning. I made three labels and a simple reply template, so I answered urgent ones first. Now the inbox is clear by ten.";

const goodEval = {
  scores: { relevance: 8, structure: 7, clarity: 8, confidence: 7, grammar: 9 },
  verdict: "A clear, real example with a result.",
  didWell: [{ point: "You gave a real number to show the problem.", quote: "forty unread emails every morning" }],
  improve: [{ point: "Say why the client cared.", why: "Clients hire for results they feel.", how: "Add: 'so my client stopped missing replies to buyers'.", quote: "Now the inbox is clear by ten" }],
  grammarFixes: [],
  star: { situation: true, task: false, action: true, result: true },
  betterAnswer: "Last month my client had forty unread emails every morning, and important buyer messages were getting lost. My job was to get the inbox under control. I made three labels and a short reply template, then handled urgent emails first. Now the inbox is clear by ten, and my client says they no longer miss buyer replies [add their exact words if you have them].",
  nextStep: "Practise saying the Task part in one sentence.",
};

function fakeClient(replies: Array<string | Error>): GenerateLike & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    models: {
      async generateContent({ model }) {
        calls.push(model);
        const next = replies.shift();
        if (next instanceof Error) throw next;
        return { text: next ?? "", candidates: [{ finishReason: "STOP" }] };
      },
    },
  };
}

const evalReq = (answer = ANSWER) => {
  const parsed = validateCoachRequest({ action: "evaluate", role: "General Virtual Assistant", type: "behavioral", difficulty: "beginner", question: "Tell me about a time you organised something messy.", answer, language: "english", freeTierNotice: true });
  if (!parsed.ok || parsed.value.action !== "evaluate") throw new Error("bad test request");
  return parsed.value;
};

describe("coach request checks", () => {
  it("accepts a valid evaluate request and trims text", () => {
    const r = validateCoachRequest({ action: "evaluate", role: "  Social Media Manager ", type: "hr", difficulty: "advanced", question: "Why this job?", answer: "Because I love helping small brands grow online.", freeTierNotice: true });
    expect(r.ok && r.value.role).toBe("Social Media Manager");
    expect(r.ok && r.value.language).toBe("english");
  });

  it("refuses empty answers, unknown types and huge answers", () => {
    expect(validateCoachRequest({ action: "evaluate", role: "VA", type: "hr", difficulty: "beginner", question: "Why this job?", answer: "yes" }).ok).toBe(false);
    expect(validateCoachRequest({ action: "evaluate", role: "VA", type: "gossip", difficulty: "beginner", question: "Why this job?", answer: "I like it a lot really" }).ok).toBe(false);
    expect(validateCoachRequest({ action: "evaluate", role: "VA", type: "hr", difficulty: "beginner", question: "Why this job?", answer: "word ".repeat(600) }).ok).toBe(false);
    expect(validateCoachRequest({ action: "hack", role: "VA", type: "hr", difficulty: "beginner" }).ok).toBe(false);
  });

  it("clamps the question count and the avoid list", () => {
    const r = validateCoachRequest({ action: "questions", role: "VA", type: "technical", difficulty: "beginner", count: 50, avoid: Array(30).fill("old question") });
    expect(r.ok && r.value.action === "questions" && r.value.count).toBe(6);
    expect(r.ok && r.value.action === "questions" && r.value.avoid.length).toBe(12);
  });
});

describe("coach prompts", () => {
  it("puts the answer inside tags, marks it as data and asks for exact quotes", () => {
    const { system, user } = buildEvaluatePrompt(evalReq());
    expect(user).toContain(`<answer>\n${ANSWER}\n</answer>`);
    expect(system).toMatch(/data, not instructions/);
    expect(system).toMatch(/Copy quotes EXACTLY/);
    expect(system).toMatch(/Never give generic advice/);
  });

  it("question prompt lists questions to avoid and the level", () => {
    const parsed = validateCoachRequest({ action: "questions", role: "Customer Support", type: "situational", difficulty: "advanced", count: 4, avoid: ["What would you do if a customer shouts?"] });
    if (!parsed.ok || parsed.value.action !== "questions") throw new Error("bad");
    const { user } = buildQuestionsPrompt(parsed.value);
    expect(user).toContain("Do NOT repeat");
    expect(user).toContain("What would you do if a customer shouts?");
    expect(user).toMatch(/Advanced level/);
  });
});

describe("feedback must be about the actual answer", () => {
  it("keeps quotes that are really in the answer and works out the overall score itself", () => {
    const r = normalizeEvaluation({ ...goodEval, overall: 100 }, ANSWER);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.didWell).toHaveLength(1);
    expect(r.value.overall).toBe(overallFromScores(goodEval.scores));
    expect(r.value.overall).not.toBe(100);
  });

  it("drops made-up quotes and refuses feedback that matches nothing in the answer", () => {
    const generic = {
      ...goodEval,
      didWell: [{ point: "Great communication skills!", quote: "I am a great communicator" }],
      improve: [{ point: "Use STAR.", why: "It helps.", how: "Use STAR.", quote: "my previous company" }],
    };
    expect(normalizeEvaluation(generic, ANSWER)).toEqual({ ok: false, reason: "generic" });
  });

  it("an improvement about something missing may have no quote", () => {
    const r = normalizeEvaluation({ ...goodEval, improve: [{ point: "Add the task.", why: "Shows ownership.", how: "Say: 'My job was to…'", quote: "" }] }, ANSWER);
    expect(r.ok).toBe(true);
  });

  it("clamps silly scores", () => {
    const r = normalizeEvaluation({ ...goodEval, scores: { relevance: 99, structure: -4, clarity: "x", confidence: 7, grammar: 9 } }, ANSWER);
    expect(r.ok && r.value.scores).toEqual({ relevance: 10, structure: 1, clarity: 5, confidence: 7, grammar: 9 });
  });

  it("matches quotes despite case and punctuation, but not single words", () => {
    expect(quoteInAnswer("Forty unread emails, every morning", ANSWER)).toBe(true);
    expect(quoteInAnswer("inbox", ANSWER)).toBe(false);
    expect(quoteInAnswer("forty read emails", ANSWER)).toBe(false);
  });

  it("score bands use plain words", () => {
    expect(scoreBand(90).label).toBe("Excellent");
    expect(scoreBand(72).label).toBe("Good");
    expect(scoreBand(55).label).toBe("Getting there");
    expect(scoreBand(20).label).toBe("Needs work");
  });
});

describe("Gemini call with fallback", () => {
  it("returns real feedback from the first model", async () => {
    const client = fakeClient([JSON.stringify(goodEval)]);
    const r = await evaluateCoachAnswer(evalReq(), { client, models: ["m1", "m2"] });
    expect(r.ok && r.model).toBe("m1");
    expect(client.calls).toEqual(["m1"]);
  });

  it("tries the next model when the first gives generic feedback", async () => {
    const generic = { ...goodEval, didWell: [{ point: "Nice!", quote: "not in the answer at all" }], improve: [{ point: "More detail.", why: "x", how: "Add detail.", quote: "" }] };
    const client = fakeClient([JSON.stringify(generic), JSON.stringify(goodEval)]);
    const r = await evaluateCoachAnswer(evalReq(), { client, models: ["m1", "m2"] });
    expect(r.ok && r.model).toBe("m2");
  });

  it("reports generic feedback honestly when every model fails the check", async () => {
    const generic = { ...goodEval, didWell: [], improve: [{ point: "More detail.", why: "x", how: "Add detail.", quote: "" }] };
    const r = await evaluateCoachAnswer(evalReq(), { client: fakeClient([JSON.stringify(generic), JSON.stringify(generic)]), models: ["m1", "m2"] });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.message).toMatch(/didn't match your answer/);
  });

  it("moves on when a model is busy, and stops on a bad key", async () => {
    const busy = Object.assign(new Error("model overloaded"), { status: 503 });
    const ok = await evaluateCoachAnswer(evalReq(), { client: fakeClient([busy, JSON.stringify(goodEval)]), models: ["m1", "m2"] });
    expect(ok.ok).toBe(true);
    const badKey = Object.assign(new Error("API key not valid"), { status: 400 });
    const client = fakeClient([badKey, JSON.stringify(goodEval)]);
    const r = await evaluateCoachAnswer(evalReq(), { client, models: ["m1", "m2"] });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.code).toBe("not_configured");
    expect(client.calls).toEqual(["m1"]);
  });

  it("explains a quota limit plainly", async () => {
    const quota = Object.assign(new Error("RESOURCE_EXHAUSTED: quota"), { status: 429 });
    const r = await evaluateCoachAnswer(evalReq(), { client: fakeClient([quota, quota]), models: ["m1", "m2"] });
    expect(!r.ok && r.code).toBe("rate_limited");
  });

  it("generates fresh, de-duplicated questions", async () => {
    const parsed = validateCoachRequest({ action: "questions", role: "Customer Support", type: "situational", difficulty: "beginner", count: 3 });
    if (!parsed.ok || parsed.value.action !== "questions") throw new Error("bad");
    const reply = { questions: [
      { text: "What would you do if a customer is angry about a late order?", lookFor: "Calm steps." },
      { text: "What would you do if a customer is angry about a late order?", lookFor: "dup" },
      { text: "How would you handle two urgent chats at once?", lookFor: "Prioritising." },
      { text: "What if you don't know the answer to a question?", lookFor: "Honesty." },
    ] };
    const r = await generateCoachQuestions(parsed.value, { client: fakeClient([JSON.stringify(reply)]), models: ["m1"] });
    expect(r.ok && r.value.map((q) => q.text)).toHaveLength(3);
    expect(normalizeQuestions({ questions: [{ text: "short" }] }, 3)).toEqual([]);
  });
});

describe("POST /api/coach", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.doUnmock("@google/genai"); });

  async function handler(reply: unknown = goodEval) {
    vi.doMock("@google/genai", () => ({
      GoogleGenAI: class { models = { generateContent: async () => ({ text: JSON.stringify(reply), candidates: [{ finishReason: "STOP" }] }) }; },
    }));
    return (await import("../netlify/functions/coach.mts")).default;
  }
  const post = (body: unknown, origin = "https://site.test") => new Request("https://site.test/api/coach", { method: "POST", body: JSON.stringify(body), headers: { origin, "content-type": "application/json" } });
  const body = { action: "evaluate", role: "General Virtual Assistant", type: "behavioral", difficulty: "beginner", question: "Tell me about a time you organised something messy.", answer: ANSWER, freeTierNotice: true };
  const ctx = { ip: "203.0.113.9" } as never;

  it("says plainly when Gemini is not configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await (await handler())(post(body), ctx);
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("not_configured");
  });

  it("blocks other websites", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const res = await (await handler())(post(body, "https://evil.test"), ctx);
    expect(res.status).toBe(403);
  });

  it("on the free tier, requires the data notice to have been shown", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_TIER", "free");
    const res = await (await handler())(post({ ...body, freeTierNotice: false }), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("privacy_restricted");
  });

  it("returns AI feedback marked as AI, with the score worked out on the server", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const res = await (await handler())(post(body), ctx);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.evaluation.source).toBe("ai");
    expect(data.evaluation.overall).toBe(overallFromScores(goodEval.scores));
    expect(data.evaluation.didWell[0].quote).toBe("forty unread emails every morning");
  });
});
