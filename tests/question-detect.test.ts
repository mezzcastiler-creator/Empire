import { describe, expect, it } from "vitest";
import { QuestionDetector, dedupeFinal, extractQuestion, scoreQuestion } from "../src/live/questionDetect";

/** What the live screen does with each sentence: likely = answer now, uncertain = ask for a tap, reject = ignore. */
const level = (text: string) => extractQuestion(text)?.level ?? "reject";

describe("interviewer questions are detected (regression set from the v3.10 audit)", () => {
  const likely = [
    "Tell me about yourself",
    "So, tell me a little bit about yourself",
    "Walk me through your experience",
    "Why should we hire you",
    "What are your strengths",
    "What are your weaknesses?",
    "How do you handle difficult clients",
    "Tell me about a challenging situation you faced at work",
    "What would you do if a client disagreed with you",
    "How do you prioritize tasks when everything is urgent",
    "What is your experience with QuickBooks",
    "Why do you want this position",
    "What are your salary expectations",
    "Do you have any questions for us",
    "Um so uh what made you apply for this role",
    "Can you give me an example",
    "I would like to know more about your Canva skills",
    "How comfortable are you working night shifts",
    "Paano mo hinahandle ang mahirap na client",
  ];
  for (const q of likely) it(`likely: ${q}`, () => expect(level(q)).toBe("likely"));

  // Short or elliptical prompts: shown for a tap, never answered by themselves.
  const tap = ["And how did that turn out", "Interesting. And then what happened after that", "Your expected rate per hour", "Tell me more", "Can you elaborate"];
  for (const q of tap) it(`needs a tap: ${q}`, () => expect(level(q)).toBe("uncertain"));
});

describe("candidate speech and small talk are ignored", () => {
  const reject = [
    "I handled calendar management for three clients",
    "What did I do? I organized the files first",
    "Can you hear me okay",
    "Okay great thank you",
    "How are you today",
    "My strengths are communication and organization",
    "So what I usually do is make a checklist",
    "The project was about social media",
    "What I like about this role is the flexibility",
    "Let me share my screen",
    "Sorry, can you repeat the question",
    "Does that make sense",
    "Do you want me to share my screen",
  ];
  for (const s of reject) it(`ignored: ${s}`, () => expect(level(s)).toBe("reject"));
});

describe("follow-ups", () => {
  it("labels short follow-ups so the screen can show them with the earlier question", () => {
    expect(scoreQuestion("Tell me more").kind).toBe("follow-up");
    expect(scoreQuestion("Can you elaborate").kind).toBe("follow-up");
    expect(scoreQuestion("Tell me about yourself").kind).toBe("question");
  });
});

describe("repeats from the recogniser", () => {
  it("does not emit the same question twice when it is re-heard with small differences", () => {
    const d = new QuestionDetector();
    expect(d.push("Tell me about yourself?")?.text).toBe("Tell me about yourself?");
    expect(d.push("Um, tell me about yourself?")).toBeNull();
  });

  it("strips overlapping words when a recogniser re-sends the end of the last result", () => {
    expect(dedupeFinal("so tell me about your last job", "about your last job and what you did there")).toBe("and what you did there");
    // Fewer than three overlapping words is ordinary speech, not a re-send.
    expect(dedupeFinal("I worked there", "there was a lot to learn")).toBe("there was a lot to learn");
  });
});
