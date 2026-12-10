// The live interview engine, end to end without a microphone: what the interviewer says goes in as
// recogniser text, and the test checks which questions come out, when, and with what context.
import { describe, expect, it } from "vitest";
import { QuestionDetector, endsMidSentence, extractQuestion, isEchoOfAnswer, refersBack } from "../src/live/questionDetect";

const level = (text: string) => extractQuestion(text)?.level ?? "reject";

/** A detector on a fake clock, plus a helper that speaks a segment and then pauses. */
function call() {
  let t = 1_000_000;
  const d = new QuestionDetector(() => t);
  return {
    d,
    wait: (ms: number) => (t += ms),
    /** One spoken segment followed by a pause long enough to end it. */
    say(text: string) {
      const early = d.push(text);
      if (early) return early;
      t += d.endpointDelay();
      const q = d.flush();
      if (q || !d.holding) return q;
      t += d.holdDelay();
      return d.flush(true);
    },
  };
}

describe("the owner's regression questions are answered automatically (no punctuation, as Android sends them)", () => {
  const questions = [
    "Tell me about yourself",
    "What are your strengths",
    "Why should we hire you",
    "How would you handle a difficult client",
    "What would you do if you missed a deadline",
    "Tell me about your previous experience",
    "Can you give me an example",
    "So what tools have you used for scheduling",
    "Do you have experience with Canva",
    "What made you apply for this role",
  ];
  for (const q of questions) it(`auto-answers: ${q}`, () => expect(call().say(q)?.level).toBe("likely"));
});

describe("questions spoken with pauses", () => {
  it("waits for the rest of a question that stopped mid-sentence instead of losing it", () => {
    const c = call();
    c.d.push("What would you do if");
    c.wait(c.d.endpointDelay());
    expect(c.d.flush()).toBeNull();
    expect(c.d.holding).toBe(true);
    c.d.push("you missed a deadline");
    c.wait(c.d.endpointDelay());
    const q = c.d.flush();
    expect(q?.text).toBe("What would you do if you missed a deadline");
    expect(q?.level).toBe("likely");
  });

  it("gives up waiting after a while and still offers what it heard", () => {
    const c = call();
    c.d.push("How would you handle a client who");
    expect(c.d.flush()).toBeNull();
    c.wait(c.d.holdDelay());
    const q = c.d.flush(true);
    expect(q).not.toBeNull();
    expect(q?.level).not.toBe("likely"); // cut off: shown for a tap, never answered by itself
  });

  it("knows which words a question can't end on", () => {
    expect(endsMidSentence("What would you do if")).toBe(true);
    expect(endsMidSentence("Tell me about your")).toBe(true);
    expect(endsMidSentence("Tell me about yourself")).toBe(false);
    expect(endsMidSentence("What would you do if?")).toBe(false);
  });

  it("answers a complete question sooner than a normal pause", () => {
    const c = call();
    c.d.push("How would you handle a difficult client");
    const fast = c.d.endpointDelay();
    const c2 = call();
    c2.d.push("The weather is nice today");
    expect(fast).toBeLessThan(c2.d.endpointDelay());
    expect(fast).toBeLessThanOrEqual(800);
  });
});

describe("follow-up questions", () => {
  it("answers 'Tell me more' without a tap, with the question it refers to", () => {
    const c = call();
    c.say("Tell me about your previous experience");
    c.wait(20_000);
    const f = c.say("Tell me more");
    expect(f?.level).toBe("likely");
    expect(f?.kind).toBe("follow-up");
    expect(f?.followUpOf).toBe("Tell me about your previous experience");
  });

  it("treats 'Can you give me an example' after a question as a follow-up to it", () => {
    const c = call();
    c.say("How would you handle a difficult client");
    c.wait(15_000);
    const f = c.say("Can you give me an example");
    expect(f?.followUpOf).toBe("How would you handle a difficult client");
  });

  it("does not treat a complete new question as a follow-up", () => {
    const c = call();
    c.say("Tell me about yourself");
    c.wait(30_000);
    expect(c.say("Why do you want to work as a virtual assistant")?.followUpOf).toBeUndefined();
    expect(c.say("Can you give me an example of a time you missed a deadline")?.followUpOf).toBeUndefined();
  });

  it("a lone 'Tell me more' with nothing before it still waits for a tap", () => {
    expect(call().say("Tell me more")?.level).toBe("uncertain");
  });

  it("forgets the earlier question after three minutes", () => {
    const c = call();
    c.say("Tell me about yourself");
    c.wait(200_000);
    expect(c.say("Tell me more")?.followUpOf).toBeUndefined();
  });

  it("joins '…and why' added straight after a question into one question", () => {
    const c = call();
    c.say("Tell me about yourself");
    c.wait(3_000);
    expect(c.say("and why you want to work as a VA")?.text).toBe("Tell me about yourself, and why you want to work as a VA");
  });

  it("recognises short prompts that refer back", () => {
    for (const p of ["Tell me more", "Can you elaborate?", "How did that turn out", "What was the result", "Can you give me an example", "And how did that go"]) expect(refersBack(p)).toBe(true);
    for (const p of ["Why do you want this job", "Tell me about yourself", "Can you give me an example of a difficult client"]) expect(refersBack(p)).toBe(false);
  });
});

describe("the candidate's own speech is not answered", () => {
  const candidate = [
    "I handled a difficult client last year",
    "What I would do is check the calendar first",
    "Why should you hire me? Because I am organized and careful.",
    "Can I ask about the schedule?",
    "Should I share my screen?",
    "What did I do? I organized the files first",
  ];
  for (const s of candidate) it(`not auto-answered: ${s}`, () => expect(level(s)).not.toBe("likely"));

  it("ignores the candidate reading the suggested answer aloud", () => {
    const answer = "I would first confirm the expected result and the deadline. Then I would break the task into steps and check the output before handing it over.";
    expect(isEchoOfAnswer("Then I would break the task into steps and check the output", [answer])).toBe(true);
    expect(isEchoOfAnswer("How would you handle a missed deadline", [answer])).toBe(false);
  });
});

describe("repeats", () => {
  it("does not answer the same question twice when the recogniser re-sends it", () => {
    const c = call();
    expect(c.say("What are your strengths")).not.toBeNull();
    c.wait(2_000);
    expect(c.say("what are your strengths")).toBeNull();
  });
});

describe("the hands-free demonstration runs on the real detector", async () => {
  const { DEMO_SCRIPT } = await import("../src/components/LiveDemo");
  it("finds each interviewer question, the follow-up and the paused question, and ignores the candidate", () => {
    const c = call();
    const out: { turn: number; text: string; followUpOf?: string; level: string }[] = [];
    DEMO_SCRIPT.forEach((turn, i) => {
      turn.heard.forEach((part, p) => {
        const last = p === turn.heard.length - 1;
        const early = c.d.push(part);
        if (early) out.push({ turn: i, ...early });
        else if (!last) {
          // The short pause inside a question: shorter than the hold, so nothing comes out yet.
          c.wait(900);
          const q = c.d.flush();
          if (q) out.push({ turn: i, ...q });
        } else {
          c.wait(c.d.endpointDelay());
          const q = c.d.flush() ?? (c.d.holding ? (c.wait(c.d.holdDelay()), c.d.flush(true)) : null);
          if (q) out.push({ turn: i, ...q });
        }
      });
      c.wait(5000);
    });
    expect(out.map((q) => q.turn)).toEqual([0, 2, 3, 4]);
    expect(out[1].followUpOf).toBe("can you tell me a little about yourself");
    expect(out[2].text).toBe("what would you do if a product detail was missing from the source sheet");
    expect(out.every((q) => q.level === "likely")).toBe(true);
  });
});
