import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { lineKey, speechText } from "../src/live/voiceKey";
import { voiceLines } from "../src/live/voiceLines";
import { INTENTS, decodeQuestion } from "../src/live/intents";
import { DEMO_PROFILE, practiceQuestions } from "../src/live/demo";

const root = join(__dirname, "..", "public", "voice");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")) as { voices: Record<string, Record<string, [string, number]>> };

describe("voice keys", () => {
  it("reads lines without the [fill-in] prompts", () => {
    expect(speechText("My rate is [your rate].")).toBe("My rate is.");
    expect(speechText("  Hello   there ")).toBe("Hello there");
  });
  it("keeps the same key for the same spoken words (matches the generated clips)", () => {
    expect(lineKey("Can you tell me a little about yourself?")).toBe("d14feacd");
    expect(lineKey("Can you tell me a little  about yourself? ")).toBe("d14feacd");
  });
});

describe("natural voice clips", () => {
  const { interviewer, coach } = voiceLines();
  it("has a clip for every fixed interview question, in both interviewer voices", () => {
    for (const voice of ["maya", "jordan"]) {
      for (const text of interviewer) {
        const hit = manifest.voices[voice]?.[lineKey(text)];
        expect(hit, `${voice}: ${text}`).toBeTruthy();
        expect(existsSync(join(root, hit[0]))).toBe(true);
      }
    }
  });
  it("has a clip for every fixed answer line and stuck phrase", () => {
    for (const text of coach) {
      const hit = manifest.voices.coach?.[lineKey(text)];
      expect(hit, text).toBeTruthy();
      expect(existsSync(join(root, hit[0]))).toBe(true);
    }
  });
  it("never makes a clip for a line that still has a [fill-in] prompt", () => {
    expect([...interviewer, ...coach].some((line) => /\[/.test(line))).toBe(false);
  });
});

describe("English first", () => {
  it("explains every kind of question in plain English, with an optional Tagalog meaning", () => {
    for (const intent of INTENTS) {
      const sample = intent.match[0].source.replace(/\\b|\(\?:|\(|\)|\?|\||\\s|\[|\]|\^|\$|\+|\*|\./g, " ");
      const decoded = decodeQuestion(sample, DEMO_PROFILE);
      expect(decoded.meaningEn.length, intent.id).toBeGreaterThan(10);
      expect(decoded.meaningTl.length).toBeGreaterThan(5);
    }
    const general = decodeQuestion("zzz", DEMO_PROFILE);
    expect(general.meaningEn).toMatch(/could you say that again/);
  });
  it("asks a clean question when the job title is unknown", () => {
    const p = structuredClone(DEMO_PROFILE);
    p.job.title = "Not stated";
    expect(practiceQuestions(p)[1]).toBe("Why are you interested in this role?");
  });
});
