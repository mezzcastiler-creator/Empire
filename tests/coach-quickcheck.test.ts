import { describe, expect, it } from "vitest";
import { quickCheck } from "../src/coach/quickCheck";
import { quoteInAnswer } from "../shared/coach";

const STORY = "Last month a customer emailed me because her order was late and she was angry. I apologised first and checked the order history in Shopify. I found the courier had lost the parcel, so I sent a replacement the same day and gave her a 10% code. She replied to thank us and left a 5 star review.";
const INTRO = "I'm Ana, and I'm a customer support VA in training. Before this I worked two years in a call centre, where I handled about 60 calls a day. I can manage an inbox and I know Canva and Google Sheets. I'm applying for this role because I enjoy helping customers and I'd like to help your team reply faster.";

function allQuotes(r: ReturnType<typeof quickCheck>) {
  return [...r.didWell.map((d) => d.quote), ...r.improve.map((i) => i.quote)].filter(Boolean);
}

describe("quick check (rules in the browser, not AI)", () => {
  it("labels itself as a quick check and every quote is the person's own words", () => {
    for (const [q, a, t] of [["Tell me about a time you handled an upset customer.", STORY, "behavioral"], ["Tell me about yourself.", INTRO, "intro"]] as const) {
      const r = quickCheck(q, a, t);
      expect(r.source).toBe("quick-check");
      expect(r.verdict).toMatch(/not AI/);
      for (const quote of allQuotes(r)) expect(quoteInAnswer(quote, a)).toBe(true);
    }
  });

  it("scores a real introduction as relevant to \"Tell me about yourself\"", () => {
    const r = quickCheck("Tell me about yourself.", INTRO, "intro");
    expect(r.scores.relevance).toBeGreaterThanOrEqual(8);
    expect(r.improve.map((i) => i.point).join(" ")).not.toMatch(/Answer the question/);
  });

  it("says plainly when a story does not answer \"Tell me about yourself\"", () => {
    const r = quickCheck("Tell me about yourself.", STORY, "intro");
    expect(r.scores.relevance).toBeLessThanOrEqual(5);
    expect(r.improve[0].point).toMatch(/introduce yourself/);
    expect(r.nextStep).toMatch(/introduce yourself/);
  });

  it("does not ask for a tool or a number the answer already has", () => {
    const r = quickCheck("Tell me about a time you handled an upset customer.", STORY, "behavioral");
    const text = r.improve.map((i) => `${i.point} ${i.how}`).join(" ");
    expect(text).not.toMatch(/Add one number|Name the tool|name of a tool/);
    expect(r.star?.result).toBe(true);
  });

  it("asks for a number when there is none, and for a result in a story without one", () => {
    const r = quickCheck("Tell me about a time you were organised.", "When I helped at my aunt's shop I made a simple list of every order in Google Sheets and I checked it every morning before we opened the store for the day.", "behavioral");
    const points = r.improve.map((i) => i.point).join(" ");
    expect(points).toMatch(/task|result|number/i);
  });

  it("flags unsure words with a quote taken from the answer", () => {
    const a = "I think I can maybe handle the calendar. I guess I am organised and I just try my best every day with the tasks I get from the team.";
    const r = quickCheck("Why should we hire you?", a, "hr");
    const hedge = r.improve.find((i) => /unsure/.test(i.point));
    expect(hedge).toBeTruthy();
    expect(quoteInAnswer(hedge!.quote, a)).toBe(true);
  });
});
