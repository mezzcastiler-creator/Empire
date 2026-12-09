// Every fixed line that has a natural voice clip in public/voice/. Used by the clip generator
// (scripts/voice/) and by a test that fails if a fixed line loses its clip. The app does not
// import this file.

import type { DecodeContext } from "./intents";
import { INTENTS, decodeQuestion } from "./intents";
import { DEMO_PERSON, DEMO_PROFILE, DEMO_QUESTIONS, FIXED_PRACTICE_QUESTIONS } from "./demo";
import { RESCUES } from "./rescue";
import { speechText } from "./voiceKey";

const A: DecodeContext = { name: "Ana", service: "admin", tools: "Canva", skill1: "Canva", project: "Project One", exp: undefined };
const B: DecodeContext = { name: "Ben", service: "e-commerce", tools: "Google Sheets", skill1: "Sheets", project: "Project Two", exp: { role: "Clerk", org: "Shop" } };

/** Answer lines that read the same for everyone (no name, tool or project in them). */
function sharedIntentLines(): string[] {
  const out: string[] = [];
  for (const intent of INTENTS) {
    const a = intent.simple(A);
    const b = intent.simple(B);
    a.forEach((line, i) => { if (line === b[i]) out.push(line); });
  }
  return out;
}

// Lines with a [fill-in prompt] are left out: they only make sense with the person's real details,
// so for those the app suggests recording the line in their own voice.
const unique = (lines: string[]) => [...new Set(lines.filter((line) => !/\[/.test(line)).map(speechText).filter(Boolean))];

export function voiceLines(): { interviewer: string[]; coach: string[] } {
  const interviewer = unique([...DEMO_QUESTIONS.map((q) => q.question), ...Object.values(FIXED_PRACTICE_QUESTIONS)]);
  const demoAnswers = [...DEMO_QUESTIONS.map((q) => q.question), ...Object.values(FIXED_PRACTICE_QUESTIONS)]
    .flatMap((q) => decodeQuestion(q, DEMO_PROFILE, DEMO_PERSON).simple);
  const general = decodeQuestion("zzz", DEMO_PROFILE, DEMO_PERSON).simple;
  const coach = unique([...RESCUES.map((r) => r.en), ...sharedIntentLines(), ...demoAnswers, ...general]);
  return { interviewer, coach };
}
