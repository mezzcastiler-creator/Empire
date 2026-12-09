// Detects interviewer questions in a live transcript.
// Pure functions + a small buffer class, so it can be unit-tested without a microphone.

const INTERROGATIVE_START = [
  // English
  "what", "what's", "whats", "why", "how", "how's", "when", "where", "who", "whom", "which",
  "can you", "could you", "would you", "will you", "do you", "did you", "have you", "had you", "are you", "were you",
  "is there", "is it", "was there", "should", "shall we", "may i ask",
  "tell me", "tell us", "walk me through", "walk us through", "take me through", "describe", "give me an example", "give us an example",
  "share", "explain", "talk me through", "talk about", "talk to me about", "help me understand", "i'd like to hear", "i would like to hear",
  "i'd love to hear", "let's talk about", "what about", "how about", "imagine", "suppose",
  // Filipino / Taglish
  "ano", "anong", "paano", "bakit", "kailan", "saan", "sino", "alin", "gaano", "ilan", "pwede mo bang", "puwede mo bang",
  "maaari mo bang", "ikwento mo", "ikuwento mo", "kwentuhan mo", "may experience ka", "meron ka bang", "nakapag",
];

// Pleasantries and call logistics are not interview questions.
const SMALL_TALK = [
  /^(can|could) you (hear|see) me\b/,
  /^(are|is) (you|it) (there|ready)\b/,
  /^(how are you|how's it going|how are things|how is your day|how was your day)\b/,
  /\byou('re| are) (on )?mute(d)?\b/,
  /^(okay|ok|alright|great|thank you|thanks|perfect|cool|sure|yes|yeah|right)[\s.!?]*$/,
  /^(thanks|thank you|nice to meet you|good (morning|afternoon|evening))\b/,
  /^is (my|the) (audio|video|connection|internet)\b/,
  /^do you have (a )?(good|stable) (connection|internet)\b/,
];

const normalize = (t: string) =>
  t
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:-]+/, "")
    .trim();

export function splitSentences(text: string): string[] {
  return normalize(text)
    .split(/(?<=[.?!])\s+(?=[A-Za-zÑñ])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function startsInterrogative(sentence: string): boolean {
  const s = sentence.toLowerCase().replace(/^(so|and|okay|ok|alright|great|now|well|next|um|uh|right|then)[,\s]+/g, "").trim();
  return INTERROGATIVE_START.some((p) => s === p || s.startsWith(p + " ") || s.startsWith(p + ","));
}

export function isSmallTalk(sentence: string): boolean {
  const s = sentence.toLowerCase().trim();
  return SMALL_TALK.some((re) => re.test(s));
}

export type QuestionLevel = "likely" | "uncertain" | "reject";

export interface QuestionScore {
  score: number;
  level: QuestionLevel;
  /** Human-readable reasons, shown when a detection is uncertain. */
  reasons: string[];
}

export interface DetectedQuestion extends QuestionScore {
  text: string;
}

const INTERVIEW_WORDS =
  /\b(experience|yourself|about you|role|position|team|company|project|example|time when|a time|challenge|handle|handled|strength|weakness|salary|expect|goal|career|manage|managed|lead|led|skills?|background|how long|years?|why|motivat|achievement|proud|conflict|mistake|learn|tools?|process|approach|five years|hire|fit|availability|start|notice period|trabaho|karanasan|kumpanya)\b/i;
const ADDRESSES_YOU = /\b(you|your|you've|you're|you'd|yourself|ka|mo|ikaw|iyong|niyo|ninyo)\b/i;
const CANDIDATE_START = /^(i|i'm|i've|i'd|i'll|im|my|we|we're|we've|our|in my|at my|for me|honestly i|so i|and i|ako|ang ginawa ko|sa akin|noong ako)\b/i;
const SELF_QUESTION = /\b(what|how|why|where|when) (did|do|would|could|should|can|have) (i|we)\b|\bwhat (i|we) (did|do)\b/i;
const FIRST_PERSON = /\b(i|i'm|i've|i'd|me|my|mine|we|our|us)\b/gi;
// Short prompts that are complete on their own ("Tell me about yourself"), so they are not treated as cut-off fragments.
const COMPLETE_SHORT_PROMPT = /\b(yourself|about you|your (background|experience|strengths?|weakness(es)?|goals?|career|availability)|ikaw|sarili mo)$/i;

/**
 * Scores how likely a sentence is an interviewer question (0–1). Heuristic, not speaker identification:
 * it can't know who spoke, so candidate-style sentences ("I managed…", "what did I do? I…") are penalised
 * and everything below "likely" needs the user's confirmation.
 */
export function scoreQuestion(sentence: string): QuestionScore {
  const s = normalize(sentence);
  const words = s.split(" ").filter(Boolean);
  const reasons: string[] = [];
  if (!s || isSmallTalk(s)) return { score: 0, level: "reject", reasons: ["Small talk"] };
  let score = 0;
  const qmark = s.endsWith("?");
  const starts = startsInterrogative(s);
  if (qmark) score += 0.35;
  if (starts) score += 0.3;
  if (!qmark && !starts) return { score: 0, level: "reject", reasons: ["Not phrased as a question"] };
  if (ADDRESSES_YOU.test(s)) score += 0.2;
  else reasons.push("doesn't address you directly");
  if (INTERVIEW_WORDS.test(s)) score += 0.15;
  const lastWord = words[words.length - 1]?.toLowerCase() ?? "";
  const incompleteEndings = new Set(["a", "an", "the", "to", "for", "with", "of", "at", "by", "about", "and", "or", "but", "because", "if", "that", "which", "who", "when", "where", "how", "what", "can", "could", "would", "should", "have", "has", "had", "do", "does", "did", "is", "are", "was", "were", "being", "been"]);
  if (incompleteEndings.has(lastWord)) {
    score -= 0.35;
    reasons.push("sounds cut off before the question finished");
  }
  if (!qmark && words.length < 6 && !COMPLETE_SHORT_PROMPT.test(s)) {
    score -= 0.15;
    reasons.push("short spoken fragment without a question mark");
  }
  if (!qmark && lastWord.length <= 2 && !["me", "it", "do", "go", "up", "on", "in", "as", "by", "of", "to", "my", "we", "us", "be", "is", "am", "no", "ai"].includes(lastWord)) {
    score -= 0.25;
    reasons.push("last word may be an incomplete speech-recognition fragment");
  }
  if (CANDIDATE_START.test(s.toLowerCase().replace(/^(so|and|okay|um|uh|well)[,\s]+/, ""))) {
    score -= 0.45;
    reasons.push("sounds like you speaking");
  }
  if (SELF_QUESTION.test(s)) {
    score -= 0.3;
    reasons.push("looks like a question you asked yourself");
  }
  const fp = (s.match(FIRST_PERSON) ?? []).length;
  if (fp >= 3 && !ADDRESSES_YOU.test(s)) {
    score -= 0.2;
    reasons.push("mostly first-person words");
  }
  if (words.length < 4 && !qmark) score -= 0.2;
  if (words.length < 3) return { score: 0, level: "reject", reasons: ["Too short"] };
  if (qmark && !starts && words.length < 5) reasons.push("very short");
  score = Math.max(0, Math.min(1, Math.round(score * 100) / 100));
  const level: QuestionLevel = score >= 0.6 ? "likely" : score >= 0.3 ? "uncertain" : "reject";
  return { score, level, reasons };
}

/** True when a sentence reads like a question or a prompt to the candidate ("Tell me about…"). */
export function isQuestionSentence(sentence: string): boolean {
  return scoreQuestion(sentence).level !== "reject";
}

/**
 * Extracts the most likely question from a chunk of speech, keeping one sentence of lead-in context.
 * Returns null when there's no question.
 */
export function extractQuestion(text: string): DetectedQuestion | null {
  const sentences = splitSentences(text);
  for (let i = sentences.length - 1; i >= 0; i--) {
    const sc = scoreQuestion(sentences[i]);
    if (sc.level === "reject") continue;
    const prev = i > 0 ? sentences[i - 1] : "";
    const words = prev.split(" ").length;
    const lead =
      prev && !isQuestionSentence(prev) && !isSmallTalk(prev) && (!CANDIDATE_START.test(prev.toLowerCase()) || ADDRESSES_YOU.test(prev)) && words >= 4 && words <= 25 ? prev + " " : "";
    const q = (lead + sentences.slice(i).join(" ")).trim();
    return { text: q.length > 600 ? q.slice(-600) : q, ...sc };
  }
  return null;
}

/**
 * Buffers final transcript segments and emits a question when:
 *  - a segment ends with "?", or
 *  - the speaker pauses (caller invokes flush() after ~1.5 s of silence) and the buffer reads like a question.
 */
export class QuestionDetector {
  private buffer = "";
  private lastEmitted = "";

  push(finalText: string): DetectedQuestion | null {
    const t = normalize(finalText);
    if (!t) return null;
    this.buffer = normalize(`${this.buffer} ${t}`);
    if (this.buffer.length > 1500) this.buffer = this.buffer.slice(-1500);
    if (/\?\s*$/.test(t)) return this.flush();
    return null;
  }

  /** Call after a pause in speech. */
  flush(): DetectedQuestion | null {
    const q = extractQuestion(this.buffer);
    this.buffer = "";
    if (!q) return null;
    if (q.text.toLowerCase() === this.lastEmitted.toLowerCase()) return null; // repeats from recogniser restarts
    this.lastEmitted = q.text;
    return q;
  }

  get pending(): string {
    return this.buffer;
  }

  reset() {
    this.buffer = "";
    this.lastEmitted = "";
  }
}

/** Some Android recognisers re-send earlier final text inside later results. Return only the new part. */
export function dedupeFinal(previous: string, next: string): string {
  const p = previous.trim().toLowerCase();
  const n = next.trim();
  if (!p) return n;
  if (n.toLowerCase() === p) return "";
  if (n.toLowerCase().startsWith(p)) return n.slice(p.length).trim();
  return n;
}
