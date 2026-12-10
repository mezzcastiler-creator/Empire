// "Quick check": simple checks that run in the browser when the AI coach is not available
// (no key, offline, daily limit reached). It is honest about being simple rules, not AI.
// Every comment points at words the person actually said, like the AI feedback does.

import { SCORE_KEYS, overallFromScores, type CoachEvaluation, type QuestionType, type ScoreKey } from "../../shared/coach";

const FILLERS = ["um", "uh", "uhm", "ah", "er", "like", "you know", "basically", "actually", "parang", "ano", "kasi", "ganun", "so yeah"];
const HEDGES = ["maybe", "i think", "i guess", "kind of", "sort of", "i'm not sure", "i am not sure", "i hope", "sorry", "just", "a little bit", "probably"];
const STOP = new Set("a an the and or but if to of in on at for with from by about as is are was were be been am do does did you your yours me my i we our they them it this that what why how when where which who would could should will can tell describe time".split(" "));

const norm = (text: string) => text.toLowerCase().replace(/[‘’`]/g, "'").replace(/[^\p{L}\p{N}'\s]/gu, " ").replace(/\s+/g, " ").trim();
const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));

/** Up to `len` of the person's own words starting where `phrase` appears (so the quote is real). */
function quoteAround(answer: string, phrase: string, len = 9): string {
  const words = answer.split(/\s+/).filter(Boolean);
  const target = norm(phrase).split(" ");
  for (let i = 0; i < words.length; i++) {
    const window = norm(words.slice(i, i + target.length).join(" "));
    if (window === target.join(" ")) {
      const start = Math.max(0, i - 2);
      return words.slice(start, Math.min(words.length, start + Math.max(len, target.length + 2))).join(" ").replace(/[,.;:!?]+$/, "");
    }
  }
  return "";
}

function sentences(answer: string): string[] {
  return answer.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 2);
}

export function quickCheck(question: string, answer: string, type: QuestionType): CoachEvaluation {
  const clean = norm(answer);
  const padded = ` ${clean} `;
  const words = clean ? clean.split(" ") : [];
  const count = (phrase: string) => (padded.match(new RegExp(` ${phrase.replace(/'/g, "'")} `, "g")) ?? []).length;
  const sents = sentences(answer);
  const avgSentence = sents.length ? words.length / sents.length : words.length;

  const fillers = FILLERS.map((w) => ({ w, n: count(w) })).filter((f) => f.n > 0);
  const fillerTotal = fillers.reduce((sum, f) => sum + f.n, 0);
  const hedges = HEDGES.filter((h) => count(h) > 0);
  const iCount = count("i") + count("i'm") + count("i've") + count("my");
  const weCount = count("we") + count("our");

  const exampleMatch = /\b(for example|for instance|one time|last (week|month|year)|when i|in my (practice )?project|at my (last|previous) job)\b/.exec(clean);
  const resultMatch = /\b(as a result|in the end|so now|now the|which meant|result was|saved|finished|on time|increased|reduced|improved|grew|\d+ ?%|\d+)\b/.exec(clean);
  const star = {
    situation: /\b(when|last (week|month|year)|at my|during|there was|one time|in my)\b/.test(clean),
    task: /\b(my (job|task|role|goal) was|i (needed|had|was asked) to|i was responsible)\b/.test(clean),
    action: /\b(i (made|created|built|set up|organi[sz]ed|wrote|called|emailed|scheduled|checked|fixed|learned|asked|planned|sorted|used|handled|replied|tracked))\b/.test(clean),
    result: Boolean(resultMatch),
  };
  const starCount = Object.values(star).filter(Boolean).length;

  const qWords = [...new Set(norm(question).split(" ").filter((w) => w.length > 3 && !STOP.has(w)))];
  // "Tell me about yourself" shares no words with a good answer, so intro answers are checked for
  // the four parts an introduction needs instead of word overlap with the question.
  const introParts = [
    /\b(i'm|i am|my name)\b/,
    /\b(experience|worked|work as|studied|graduated|years?|background|before this|currently|freelanc\w*|practice project)\b/,
    /\b(skills?|good at|i can|i know how|tools?|canva|excel|sheets|shopify|wordpress|crm|inbox|calendar)\b/,
    /\b(apply\w*|this (role|job|position)|interested in|excited|looking for|help your|for your)\b/,
  ];
  const introFound = introParts.filter((r) => r.test(clean)).length;
  // With fewer than two content words ("Why should we hire you?") word overlap says nothing.
  const overlap = qWords.length >= 2 ? qWords.filter((w) => clean.includes(w.slice(0, Math.max(4, w.length - 2)))).length / qWords.length : 0.5;
  const isStory = type === "behavioral" || type === "situational";
  const hasNumber = /\b\d+\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|half)\b/.test(clean);
  const hasTool = /\b(canva|excel|sheets|google|shopify|wordpress|trello|asana|notion|slack|zoom|gmail|outlook|hubspot|quickbooks|xero|zendesk|freshdesk|meta|facebook|instagram|tiktok|linkedin|crm|calendly|clickup|airtable|zapier|chatgpt|figma)\b/.test(clean);
  const mentionsJob = /\b(client|this (role|job|position)|your (business|team|company|customers?)|for you|the job)\b/.test(clean);

  const scores: Record<ScoreKey, number> = {
    relevance: type === "intro" ? clamp(2 + introFound * 2) : clamp(3 + overlap * 6 + (words.length >= 25 ? 1 : 0)),
    structure: clamp(isStory ? 2 + starCount * 2 : 4 + (sents.length >= 3 ? 2 : 0) + (exampleMatch ? 2 : 0) + (words.length >= 40 ? 1 : 0)),
    clarity: clamp(9 - (avgSentence > 28 ? 3 : avgSentence > 22 ? 1.5 : 0) - (words.length > 200 ? 2 : 0) - (words.length < 20 ? 2 : 0) - Math.min(3, fillerTotal * 0.5)),
    confidence: clamp(8 - hedges.length * 1.2 - (weCount > iCount + 1 ? 1.5 : 0) + (iCount >= 2 ? 1 : 0)),
    grammar: clamp(7 - ((/(^|[.!?]\s+)[a-z]/.test(answer.trim()) || / i /.test(` ${answer} `)) ? 1.5 : 0) - (/\b(alot|could of|would of|should of)\b/i.test(answer) ? 1.5 : 0)),
  };

  const didWell: CoachEvaluation["didWell"] = [];
  if (exampleMatch) {
    const quote = quoteAround(answer, exampleMatch[0]);
    if (quote) didWell.push({ point: "You gave a real example. Interviewers trust examples more than claims.", quote });
  }
  if (resultMatch) {
    const quote = quoteAround(answer, resultMatch[0]);
    if (quote && !didWell.some((d) => d.quote === quote)) didWell.push({ point: "You mentioned a result. That shows your work made a difference.", quote });
  }
  if (iCount >= 2 && didWell.length < 3) {
    const quote = quoteAround(answer, count("i") ? "i" : "my", 7);
    if (quote) didWell.push({ point: "You talked about what YOU did, which shows ownership.", quote });
  }

  const improve: CoachEvaluation["improve"] = [];
  if (scores.relevance <= 5 && words.length >= 8) {
    const quote = sents[0] ? quoteAround(answer, sents[0].split(/\s+/).slice(0, 3).join(" "), 8) : "";
    improve.push(type === "intro"
      ? { point: "Answer the question that was asked: introduce yourself.", why: "\"Tell me about yourself\" wants who you are, what you can do and why you want this job, not only one story.", how: "Start with \"I'm [name], and I [what you do]\", add one skill with a short example, then say why you want this role.", quote }
      : { point: "Answer the exact question first.", why: "If the first sentence doesn't answer the question, the interviewer may think you missed it.", how: `Start with one sentence that answers "${question.replace(/[?.!]+$/, "")}" directly, then give your example.`, quote });
  }
  if (words.length < 30) improve.push({ point: "Your answer is very short.", why: "A short answer can sound unprepared, and the interviewer learns little about you.", how: "Add one real example: \"For example, in my practice project, I…\" and finish with the result.", quote: "" });
  if (words.length > 200) improve.push({ point: "Your answer is long.", why: "Interviewers lose focus after about a minute and a half.", how: "Keep three or four sentences: the main point, one example, the result.", quote: "" });
  if (isStory && !star.task) improve.push({ point: "Say what YOUR task was.", why: "The interviewer wants to know what you were responsible for, not only what happened.", how: "Add one sentence like: \"My job was to…\"", quote: "" });
  if (isStory && !star.result) improve.push({ point: "Finish with the result.", why: "The result proves your actions worked. Without it, the story feels unfinished.", how: "End with: \"As a result, …\" and a number if you honestly have one.", quote: "" });
  if (!isStory && !exampleMatch) improve.push({ point: "Add a real example.", why: "Anyone can say they are organised. An example proves it.", how: "Add: \"For example, when I…\" with something from a job, school or practice project.", quote: "" });
  if (hedges.length) {
    const quote = quoteAround(answer, hedges[0], 7);
    improve.push({ point: `Remove unsure words like "${hedges[0]}".`, why: "Words like this make you sound less sure of your own work.", how: `Say it directly. Instead of "${hedges[0]} I can", say "I can".`, quote });
  }
  if (fillerTotal >= 3) {
    const quote = quoteAround(answer, fillers[0].w, 7);
    improve.push({ point: `Fewer filler words (${fillers.map((f) => `"${f.w}" ×${f.n}`).join(", ")}).`, why: "Too many fillers make it harder to follow you.", how: "Pause silently for a second instead. A short pause sounds calm and confident.", quote });
  }
  if (weCount > iCount + 1) {
    const quote = quoteAround(answer, "we", 7);
    improve.push({ point: "Say \"I\" more than \"we\".", why: "The interviewer is hiring you, so they need to hear your part.", how: "Change \"we made\" to \"I made\" where it was really you.", quote });
  }
  if (!improve.length && (!hasNumber || !hasTool)) {
    improve.push(!hasNumber
      ? { point: "Add one number.", why: "A number makes your example easy to remember and believe.", how: "Add how many, how often or how long, e.g. \"about 30 emails a day\", but only if it's true.", quote: "" }
      : { point: "Name the tool you used.", why: "Clients hire VAs who already know their tools.", how: "Say which app you used, e.g. \"I tracked it in Google Sheets\".", quote: "" });
  }
  if (!improve.length && !mentionsJob) improve.push({ point: "Connect it to this job.", why: "The interviewer is asking themselves: how does this help me?", how: "End with one sentence like: \"I'd do the same for your customers.\"", quote: "" });
  if (!improve.length) improve.push({ point: "Say it out loud in under 90 seconds.", why: "Your written answer is already strong. Saying it calmly is the next skill.", how: "Use the mic button, time yourself, and try it once more without reading.", quote: "" });

  const templates: Record<QuestionType, string> = {
    intro: "I'm [your name], and I [what you do or are learning now]. Before this, I [relevant background: job, studies or practice projects], where I [one skill with a small example]. I'm applying for this role because [specific reason about the job], and I'm ready to help with [one task from the job post].",
    hr: "[Direct answer in one sentence.] For example, [a short real example from a job, school or practice project]. That's why [how it connects to this job and helps the client].",
    behavioral: "When [the situation: where and when], my job was to [your task]. First I [action one], then I [action two]. As a result, [the result, with a number if it's true]. What I learned is [one lesson].",
    situational: "First, I would [first step, often: understand the problem or ask a question]. Then I would [action] and keep the client updated by [how you communicate]. Finally, I would [how you prevent it next time]. For example, [a similar real situation if you have one].",
    technical: "I usually [your method or tool]. For example, [a task you did, real or from a practice project]: I [steps]. To check quality, I [how you check]. The result was [outcome].",
  };

  const scoresClean = Object.fromEntries(SCORE_KEYS.map((k) => [k, scores[k]])) as Record<ScoreKey, number>;
  return {
    overall: overallFromScores(scoresClean),
    scores: scoresClean,
    verdict: "Quick check by simple rules (not AI): length, structure words, examples, results, unsure words and fillers.",
    didWell: didWell.slice(0, 3),
    improve: improve.slice(0, 3),
    grammarFixes: [],
    star: isStory ? star : null,
    betterAnswer: templates[type],
    nextStep: improve[0] ? `Try again and focus on one thing: ${improve[0].point.toLowerCase()}` : "Try a harder question.",
    source: "quick-check",
  };
}
