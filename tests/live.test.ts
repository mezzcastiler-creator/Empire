import { describe, expect, it } from "vitest";
import { QuestionDetector, dedupeFinal, extractQuestion, isQuestionSentence, isSmallTalk, scoreQuestion } from "../src/live/questionDetect";
import { RequestDeduper, questionKey, sameQuestion } from "../src/live/dedupe";
import { DEMO_PROFILE, DEMO_QUESTIONS } from "../src/live/demo";

describe("question detection: true questions", () => {
  it.each([
    "Can you tell me about your experience managing an online community?",
    "Tell me about a time you handled a difficult member",
    "Walk me through how you run an AMA",
    "So how would you grow engagement in the first ninety days",
    "Paano mo hinahandle ang mga toxic na members",
    "Why do you want to work here?",
    "What tools did you use for reporting",
    "Tell me about yourself",
  ])("detects: %s", (q) => expect(isQuestionSentence(q)).toBe(true));

  it("rates a clear interview question as likely", () => {
    expect(scoreQuestion("Can you tell me about your experience managing an online community?").level).toBe("likely");
    expect(scoreQuestion("Tell me about yourself").level).toBe("likely");
  });
});

describe("question detection: false positives from candidate speech and small talk", () => {
  it.each([
    "Can you hear me?",
    "You're on mute",
    "Okay great.",
    "We are a payments company based in Singapore.",
    "Thanks for joining today",
    "How are you doing today?",
    "I managed a community of twelve thousand members.",
  ])("ignores: %s", (s) => expect(isQuestionSentence(s)).toBe(false));

  it("penalises the candidate's own rhetorical questions", () => {
    const s = scoreQuestion("And what did I do? I wrote a moderation guide for my team");
    expect(s.level).not.toBe("likely");
  });

  it("penalises answers that start in first person", () => {
    const s = scoreQuestion("I think what you're asking is how I handled moderation?");
    expect(s.level).not.toBe("likely");
    expect(s.reasons.join(" ")).toMatch(/sounds like you speaking/);
  });

  it("marks short ambiguous questions as uncertain with reasons", () => {
    const s = scoreQuestion("Is that right?");
    expect(s.level).toBe("uncertain");
    expect(s.reasons.length).toBeGreaterThan(0);
  });

  it("classifies small talk", () => expect(isSmallTalk("can you hear me okay")).toBe(true));
});

describe("question extraction and buffering", () => {
  it("keeps a short lead-in sentence for context", () => {
    expect(extractQuestion("I see you worked at Harborlight Labs. How big was the community there?")?.text).toBe(
      "I see you worked at Harborlight Labs. How big was the community there?",
    );
  });

  it("returns null for statements", () => expect(extractQuestion("Our team is fully remote. We use Slack a lot.")).toBeNull());

  it("emits on a question mark, and after a pause otherwise", () => {
    const d = new QuestionDetector();
    expect(d.push("Thanks for joining.")).toBeNull();
    expect(d.push("Why are you interested in this role?")?.text).toBe("Why are you interested in this role?");
    expect(d.push("Tell me about your experience with Discord moderation")).toBeNull();
    expect(d.flush()?.text).toBe("Tell me about your experience with Discord moderation");
    expect(d.flush()).toBeNull();
  });

  it("ignores duplicate emissions from recogniser restarts", () => {
    const d = new QuestionDetector();
    expect(d.push("Why this role?")?.text).toBe("Why this role?");
    expect(d.push("Why this role?")).toBeNull();
  });

  it("dedupes cumulative Android finals", () => {
    expect(dedupeFinal("tell me about", "tell me about yourself")).toBe("yourself");
    expect(dedupeFinal("same text", "same text")).toBe("");
    expect(dedupeFinal("", "new")).toBe("new");
  });
});

describe("duplicate request prevention", () => {
  it("normalises fillers and punctuation", () => {
    expect(questionKey("Um, so why do you want this role?")).toBe("why do you want this role");
  });
  it("treats rephrased repeats as the same question", () => {
    expect(sameQuestion("Why do you want this role?", "so why do you want this role")).toBe(true);
    expect(sameQuestion("Why do you want this role?", "What are your salary expectations?")).toBe(false);
  });
  it("blocks the same question inside the window and allows it after", () => {
    const d = new RequestDeduper(1000);
    d.add("Tell me about yourself", "a", 0);
    expect(d.find("tell me about yourself?", 500)).toBe("a");
    expect(d.find("tell me about yourself?", 1500)).toBeNull();
  });
  it("forgets failed requests so they can be retried", () => {
    const d = new RequestDeduper();
    d.add("Why this company?", "x", 0);
    d.forget("x");
    expect(d.find("Why this company?", 10)).toBeNull();
  });
});

describe("demo data", () => {
  it("has five scripted questions with illustrative raw answers", () => {
    expect(DEMO_QUESTIONS).toHaveLength(5);
    for (const q of DEMO_QUESTIONS) expect(q.illustrative.answer.split(" ").length).toBeLessThanOrEqual(60);
    expect(DEMO_PROFILE.candidate.experience[0].organization).toMatch(/fictional/);
  });
});
