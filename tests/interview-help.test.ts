import { describe, expect, it } from "vitest";
import { DEMO_PROFILE } from "../shared/demo-profile";
import { decodeQuestion, findIntent, keyWords, needsFilling, contextFrom } from "../src/live/intents";
import { channelActive, classifySpeaker, majority, type ChannelState } from "../src/live/speakerSense";
import { reviewAnswer } from "../src/live/answerReview";
import { RESCUES } from "../src/live/rescue";
import { ROADMAP } from "../src/careers/roadmap";
import type { ExtractResult } from "../shared/types";

const blank: ExtractResult = {
  ...DEMO_PROFILE,
  job: { ...DEMO_PROFILE.job, title: "" },
  candidate: { ...DEMO_PROFILE.candidate, headline: "", skills: [], projects: [], experience: [] },
};

describe("Tagalog question decoder", () => {
  it.each([
    ["Can you tell me about yourself?", "intro"],
    ["Tell me about a time you made a mistake.", "mistake"],
    ["Tell me about a time you worked on a team.", "example"],
    ["How would you respond to a customer asking about a delayed order?", "support"],
    ["What would you do if a product detail was missing from the source sheet?", "unclear"],
    ["How do you check your work before handing it over?", "data"],
    ["What is your expected rate?", "rate"],
    ["Do you have any questions for us?", "ask-us"],
    ["Are you comfortable working night shift in US time zone?", "timezone"],
    ["Can you tell me about your experience with Canva?", "tool"],
  ])("reads %j as %s", (question, id) => {
    expect(findIntent(question)?.id).toBe(id);
  });

  it("explains the question in Tagalog and gives three short English lines", () => {
    const d = decodeQuestion("Can you tell me about yourself?", DEMO_PROFILE, "Alex Rivera");
    expect(d.meaningTl.length).toBeGreaterThan(20);
    expect(d.simple).toHaveLength(3);
    expect(d.simple[0]).toBe("Hi, I'm Alex Rivera. I'm an E-commerce virtual assistant.");
    for (const line of d.simple) expect(line.split(" ").length).toBeLessThanOrEqual(24);
  });

  it("uses only facts from the profile, and leaves [blanks] for anything it does not know", () => {
    const d = decodeQuestion("Can you tell me about yourself?", blank);
    expect(d.simple.join(" ")).toContain("[your name]");
    expect(d.simple.some(needsFilling)).toBe(true);
    expect(d.simple.join(" ")).not.toMatch(/Alex|Northstar|Google Sheets/);
  });

  it("never claims paid client work for the fictional practice profile", () => {
    const ctx = contextFrom(DEMO_PROFILE);
    expect(ctx.exp).toBeUndefined();
    expect(ctx.project).toBe("Northstar Home Goods product catalogue");
  });

  it("falls back to a polite generic answer and a way to ask again", () => {
    const d = decodeQuestion("Blorp flarn?", DEMO_PROFILE);
    expect(d.intent).toBeNull();
    expect(d.meaningTl).toContain("could you say that again");
  });

  it("finds interview words with their Tagalog meaning", () => {
    const words = keyWords("What are your strengths and how do you handle deadlines?");
    expect(words.map((w) => w.en)).toEqual(expect.arrayContaining(["deadline", "handle"]));
    expect(words.every((w) => w.tl.length > 0)).toBe(true);
  });
});

describe("who is speaking (by audio channel)", () => {
  const fresh = (): ChannelState => ({ noise: 0, lastActive: -Infinity });

  it("calls the interviewer when the shared call audio is loud", () => {
    const call = fresh();
    const mic = fresh();
    for (let t = 0; t < 2000; t += 70) channelActive(0.003, call, t, 0.01);
    expect(channelActive(0.08, call, 2100, 0.01)).toBe(true);
    expect(classifySpeaker(2150, call, mic, true)).toBe("interviewer");
  });

  it("calls you when only the microphone is active", () => {
    const call = fresh();
    const mic = fresh();
    for (let t = 0; t < 2000; t += 70) { channelActive(0.003, call, t, 0.01); channelActive(0.004, mic, t, 0.014); }
    channelActive(0.09, mic, 2100, 0.014);
    expect(classifySpeaker(2150, call, mic, true)).toBe("you");
  });

  it("does not guess without call audio, and goes quiet after the hold time", () => {
    const call = fresh();
    const mic: ChannelState = { noise: 0.004, lastActive: 1000 };
    expect(classifySpeaker(1100, call, mic, false)).toBe("silent");
    expect(classifySpeaker(5000, call, mic, true)).toBe("silent");
  });

  it("labels an utterance by the majority of samples in its time window", () => {
    const samples = [
      { t: 100, s: "you" as const }, { t: 200, s: "interviewer" as const }, { t: 300, s: "interviewer" as const },
      { t: 400, s: "silent" as const }, { t: 900, s: "you" as const },
    ];
    expect(majority(samples, 100, 400)).toBe("interviewer");
    expect(majority(samples, 800, 1000)).toBe("you");
    expect(majority(samples, 2000, 3000)).toBe("silent");
  });

  it("keeps steady background hum from counting as speech", () => {
    const st = fresh();
    let on = 0;
    for (let t = 0; t < 5000; t += 70) if (channelActive(0.02, st, t, 0.01)) on++;
    expect(on).toBeLessThan(3);
  });
});

describe("answer feedback", () => {
  it("praises a full answer with an example and the person's real skills", () => {
    const text = "Hi, I'm Alex. For example, in my practice project I organised a product catalogue in Google Sheets and checked every listing before I sent it. I reply quickly and I ask questions when something is unclear, so the client always knows what is happening with the work.";
    const r = reviewAnswer(text, 25, DEMO_PROFILE);
    expect(r.hasExample).toBe(true);
    // Shown as written on the resume.
    expect(r.usesProfile).toContain("Google Sheets");
    expect(r.tips.filter((t) => t.kind === "fix")).toHaveLength(0);
  });

  it("flags a short answer, filler words and a fast pace, each with Tagalog", () => {
    const r = reviewAnswer("um I am uh good at um parang everything", 3);
    expect(r.words).toBe(9);
    expect(r.wpm).toBeNull();
    expect(r.fillers.reduce((n, f) => n + f.count, 0)).toBe(4);
    const fixes = r.tips.filter((t) => t.kind === "fix");
    expect(fixes.length).toBeGreaterThanOrEqual(3);
    expect(fixes.every((t) => t.tl.length > 0)).toBe(true);
    const fast = reviewAnswer(Array(60).fill("work").join(" "), 15);
    expect(fast.wpm).toBe(240);
    expect(fast.tips.some((t) => /spoke fast/.test(t.text))).toBe(true);
  });

  it("suggests an example from the person's real job, and counts the employer as an example", () => {
    const own = { ...DEMO_PROFILE, candidate: { ...DEMO_PROFILE.candidate, experience: [{ role: "Customer Service Representative", organization: "Teleperformance Philippines", period: "2022 – Present", highlights: ["Answered 60+ tickets a day"] }] } };
    const vague = reviewAnswer("I am a hard worker and I always do my best for the team every single day without fail.", 12, own);
    expect(vague.hasExample).toBe(false);
    expect(vague.tips.some((t) => t.text.includes("at Teleperformance Philippines, I"))).toBe(true);
    expect(vague.tips.some((t) => /practice project/.test(t.text))).toBe(false);
    const concrete = reviewAnswer("At Teleperformance Philippines I answer about sixty chat tickets a day and keep customers updated until each one is solved.", 12, own);
    expect(concrete.hasExample).toBe(true);
    expect(concrete.usesProfile).toContain("Teleperformance Philippines");
  });

  it("says so when nothing was captured", () => {
    const r = reviewAnswer("   ", 10);
    expect(r.words).toBe(0);
    expect(r.tips).toEqual([expect.objectContaining({ kind: "fix", text: expect.stringMatching(/No answer/) })]);
  });
});

describe("rescue phrases and first-client roadmap", () => {
  it("has polite rescue lines, each with a Tagalog meaning", () => {
    expect(RESCUES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(RESCUES.map((r) => r.id)).size).toBe(RESCUES.length);
    for (const r of RESCUES) { expect(r.en).toMatch(/[.?!]$/); expect(r.tl.length).toBeGreaterThan(5); }
  });

  it("walks from zero to a first client in ten steps, each with to-dos and Tagalog", () => {
    expect(ROADMAP).toHaveLength(10);
    expect(ROADMAP[0].id).toBe("service");
    expect(ROADMAP[ROADMAP.length - 1].id).toBe("start");
    for (const step of ROADMAP) { expect(step.todo.length).toBeGreaterThan(0); expect(step.tl.length).toBeGreaterThan(10); }
  });
});
