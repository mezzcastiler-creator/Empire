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
  // Indirect prompts: "I'd like to know more about your…" is a question even without "?".
  "i would like to know", "i'd like to know", "i want to know", "i wanted to know", "i'm curious", "i am curious",
  "i'd like to understand", "i would like to understand", "i'd like to ask", "i would like to ask", "i'm interested to know", "i'm interested to hear",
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
  // The candidate checking in or asking for a repeat: not a question to answer.
  /^(sorry,? )?(can|could) you (please )?(repeat|say that again)\b/,
  /^(sorry,? )?what was the question\b/,
  /\bdoes (that|this) make sense\b/,
  /\byou know what i mean\b/,
  /^(is|was) that (okay|ok|clear|alright|fine)\b/,
  /^(shall|should) we (start|begin|get started)\b/,
  /^is (this|now) (still )?a good time\b/,
  /\bshare (my|your|the) screen\b/,
];

/** Leading fillers are stripped one after another ("Um so uh what made you…"). */
const LEADING_FILLER = /^(so|and|okay|ok|alright|all right|great|now|well|next|um+|uh+|hmm+|right|then|interesting|good|nice|cool|perfect|i see|got it)[,.\s]+/;
function stripFillers(text: string): string {
  let s = text.toLowerCase().trim();
  for (let i = 0; i < 6; i++) {
    const next = s.replace(LEADING_FILLER, "");
    if (next === s) break;
    s = next.trim();
  }
  return s;
}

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
  const s = stripFillers(sentence);
  return INTERROGATIVE_START.some((p) => s === p || s.startsWith(p + " ") || s.startsWith(p + ","));
}

const INDIRECT_PROMPT = /^(i would like to (know|understand|ask)|i'd like to (know|understand|ask)|i (want|wanted) to know|i'm curious|i am curious|i'm interested to (know|hear))\b/;
/** Elliptical prompts such as "Your expected rate per hour": a question, but short enough to need a tap. */
const YOUR_PROMPT =
  /^(your|ang (iyong|inyong)) (expected |current |desired |asking |biggest |greatest |main |previous |last |typical |ideal |preferred )?(rate|salary|pay|availability|schedule|strengths?|weakness(es)?|experience|background|goals?|reason|notice period|time ?zone|start date|hours)\b/;
/** Short follow-ups that only make sense with the previous question. */
const FOLLOW_UP =
  /^(tell me more|can you elaborate|could you elaborate|can you expand|could you expand|go on|like what|such as|for example|what else|anything else|why is that|how so|in what way|what do you mean|can you explain (that|more|further)|and then what)\b/;

export function isSmallTalk(sentence: string): boolean {
  const s = sentence.toLowerCase().trim();
  return SMALL_TALK.some((re) => re.test(s));
}

export type QuestionLevel = "likely" | "uncertain" | "reject";

export interface QuestionScore {
  score: number;
  level: QuestionLevel;
  /** "follow-up": a short prompt ("Tell me more") that refers to the previous question. */
  kind?: "question" | "follow-up";
  /** Human-readable reasons, shown when a detection is uncertain. */
  reasons: string[];
}

export interface DetectedQuestion extends QuestionScore {
  text: string;
}

// Word stems, so "strengths", "challenging", "clients" and "shifts" count too.
const INTERVIEW_WORDS =
  /\b(experienc|yourself|about you|role|position|team|compan|project|example|time when|a time|challeng|handl|strength|weakness|salar|expect|goal|career|manag|lead|led\b|skill|background|how long|years?\b|why\b|motivat|achiev|proud|conflict|mistake|learn|tool|process|approach|five years|hire|hiring|fit\b|availab|start|notice period|client|customer|shift|schedul|deadline|priorit|task|software|remote|job|rate\b|trabaho|karanasan|kumpanya|kliyente)/i;
const ADDRESSES_YOU = /\b(you|your|you've|you're|you'd|yourself|ka|mo|ikaw|iyong|niyo|ninyo)\b/i;
const CANDIDATE_START = /^(i|i'm|i've|i'd|i'll|im|my|we|we're|we've|our|in my|at my|for me|honestly i|so i|and i|ako|ang ginawa ko|sa akin|noong ako)\b/i;
// "What did I do?" is the candidate thinking aloud. ("Why should we hire you" uses "we" and is the interviewer.)
const SELF_QUESTION = /\b(what|how|why|where|when) (did|do|would|could|should|can|have) i\b|\bwhat i (did|do)\b/i;
// "Why should you hire me?" or "Can I ask about the schedule?": the candidate talking, not a question for them.
const CANDIDATE_ASKS = /\b(hire|choose|pick|select|consider|take) me\b|^(can|may|could|should|shall) i\b/i;
// "What I like about…", "So what I usually do is…": a statement that starts like a question.
const STATEMENT_START = /^(what|how|why|when|where) (i|we|i'm|i've|i'd|my|our)\b/i;
const FIRST_PERSON = /\b(i|i'm|i've|i'd|me|my|mine|we|our|us)\b/gi;
// A sentence that answers the question just before it ("Because…", "I think…", "Well, I…").
const ANSWER_START = /^(because|i|i'm|i've|i'd|i think|i believe|my answer|kasi|dahil)\b/i;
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
  const bare = stripFillers(s);
  const qmark = s.endsWith("?");
  const followUp = FOLLOW_UP.test(bare);
  const yourPrompt = YOUR_PROMPT.test(bare);
  const indirect = INDIRECT_PROMPT.test(bare);
  const starts = startsInterrogative(s) || followUp;
  const addressesYou = ADDRESSES_YOU.test(s);
  if (qmark) score += 0.35;
  if (starts || yourPrompt) score += 0.3;
  if (!qmark && !starts && !yourPrompt) return { score: 0, level: "reject", reasons: ["Not phrased as a question"] };
  if (addressesYou) score += 0.2;
  else reasons.push("doesn't address you directly");
  if (INTERVIEW_WORDS.test(s)) score += 0.15;
  // A question word followed by "you/your" is the clearest sign of a question to the candidate.
  if (starts && !followUp && addressesYou) score += 0.15;
  const lastWord = words[words.length - 1]?.toLowerCase() ?? "";
  const prevWord = words[words.length - 2]?.toLowerCase() ?? "";
  const incompleteEndings = new Set(["a", "an", "the", "to", "for", "with", "of", "at", "by", "about", "and", "or", "but", "because", "if", "that", "which", "who", "when", "where", "how", "what", "can", "could", "would", "should", "have", "has", "had", "do", "does", "did", "is", "are", "was", "were", "being", "been"]);
  // "after that", "about that" end a sentence normally.
  const closedThat = lastWord === "that" && ["after", "before", "about", "like", "with", "from", "of", "on", "for", "at", "by", "than", "do", "did", "handle", "handled", "mean", "feel", "felt"].includes(prevWord);
  if (incompleteEndings.has(lastWord) && !closedThat) {
    score -= 0.35;
    reasons.push("sounds cut off before the question finished");
  }
  if (!qmark && words.length < 6 && !COMPLETE_SHORT_PROMPT.test(s)) {
    score -= 0.15;
    reasons.push("is a short spoken fragment without a question mark");
  }
  if (!qmark && lastWord.length <= 2 && !["me", "it", "do", "go", "up", "on", "in", "as", "by", "of", "to", "my", "we", "us", "be", "is", "am", "no", "ai"].includes(lastWord)) {
    score -= 0.25;
    reasons.push("may end on a word the speech recogniser cut off");
  }
  if (!indirect && CANDIDATE_START.test(bare)) {
    score -= 0.45;
    reasons.push("sounds like you speaking");
  }
  if (STATEMENT_START.test(bare)) {
    score -= 0.45;
    reasons.push("sounds like you explaining something");
  }
  if (SELF_QUESTION.test(s)) {
    score -= 0.45;
    reasons.push("looks like a question you asked yourself");
  }
  if (CANDIDATE_ASKS.test(bare)) {
    score -= 0.45;
    reasons.push("sounds like you asking the interviewer");
  }
  const fp = (s.match(FIRST_PERSON) ?? []).length;
  if (fp >= 3 && !addressesYou) {
    score -= 0.2;
    reasons.push("uses mostly first-person words");
  }
  if (words.length < 4 && !qmark) score -= 0.2;
  if (words.length < (followUp ? 2 : 3)) return { score: 0, level: "reject", reasons: ["Too short"] };
  if (qmark && !starts && words.length < 5) reasons.push("is very short");
  if (followUp) {
    // Never answered by itself: it needs the previous question, so the user confirms it.
    score = Math.min(Math.max(score, 0.45), 0.55);
    reasons.length = 0;
    reasons.push("is a follow-up to the previous question");
  }
  if (yourPrompt && !qmark && !starts) {
    score = Math.min(score, 0.55);
    reasons.push("is a short prompt without a question word");
  }
  score = Math.max(0, Math.min(1, Math.round(score * 100) / 100));
  const level: QuestionLevel = score >= 0.6 ? "likely" : score >= 0.3 ? "uncertain" : "reject";
  return { score, level, reasons, kind: followUp ? "follow-up" : "question" };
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
    let sc = scoreQuestion(sentences[i]);
    if (sc.level === "reject") continue;
    // "Why should you hire me? Because I…": a question answered in the same breath is the candidate's own.
    const next = sentences[i + 1];
    if (next && ANSWER_START.test(stripFillers(next))) {
      const score = Math.max(0, Math.round((sc.score - 0.4) * 100) / 100);
      sc = { ...sc, score, level: score >= 0.6 ? "likely" : score >= 0.3 ? "uncertain" : "reject", reasons: [...sc.reasons, "was answered straight away by the same speaker"] };
      if (sc.level === "reject") continue;
    }
    const prev = i > 0 ? sentences[i - 1] : "";
    const words = prev.split(" ").length;
    const lead =
      prev && !isQuestionSentence(prev) && !isSmallTalk(prev) && (!CANDIDATE_START.test(prev.toLowerCase()) || ADDRESSES_YOU.test(prev)) && words >= 4 && words <= 25 ? prev + " " : "";
    const q = (lead + sentences.slice(i).join(" ")).trim();
    return { text: q.length > 600 ? q.slice(-600) : q, ...sc };
  }
  return null;
}

/** Words a spoken question can't end on: hearing one at a pause means the speaker is mid-sentence. */
const OPEN_ENDINGS = new Set(["a", "an", "the", "to", "for", "with", "of", "at", "by", "about", "and", "or", "but", "because", "if", "whether", "that", "which", "who", "when", "where", "how", "what", "can", "could", "would", "should", "will", "have", "has", "had", "do", "does", "did", "is", "are", "was", "were", "your", "you", "my", "our", "their", "um", "uh", "so", "like", "um,", "uh,"]);

/** True when the text stops in the middle of a sentence ("What would you do if…"). */
export function endsMidSentence(text: string): boolean {
  const t = normalize(text);
  if (!t || /[.?!]$/.test(t)) return false;
  const last = t.split(" ").pop()!.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
  return OPEN_ENDINGS.has(last);
}

/** Prompts that only make sense with the previous question ("Tell me more", "Can you give me an example"). */
const REFERS_BACK = new RegExp(
  "^(" +
    [
      // open-ended continuations: may go on ("tell me more about that project")
      "tell (me|us) more", "(can|could) you (elaborate|expand)", "elaborate", "go on", "what else", "anything else", "what do you mean",
      "(can|could) you explain (that|more|further)", "and then what", "what happened (next|after that|after)", "how did (that|it) (go|turn out|end)",
      "what was the (result|outcome)", "how did you (do|handle) (that|it)", "why is that", "how so", "in what way",
    ].join("|") +
    ")\\b|^(" +
    [
      // complete only as they are: "Can you give me an example" (but not "…an example of a time you…")
      "(can|could|would) you give (me|us) (an|a|another|one) (more |specific |concrete |real )?example( of that)?", "give (me|us) (an|a|another) example( of that)?",
      "any examples?", "like what", "such as", "for example", "why",
    ].join("|") +
    ")$",
);

/** True for a short prompt that refers to the previous question. */
export function refersBack(text: string): boolean {
  const s = stripFillers(normalize(text)).replace(/[?.!]+$/, "");
  return REFERS_BACK.test(s) || (/^(and|so)\b/.test(normalize(text).toLowerCase()) && /\b(that|it|this)\b/.test(s) && s.split(" ").length <= 9);
}

export interface EmittedQuestion extends DetectedQuestion {
  /** The earlier question this one follows up on ("Tell me more" after "Tell me about yourself"). */
  followUpOf?: string;
}

/** How long a follow-up can still refer to the previous question. */
const FOLLOW_UP_WINDOW_MS = 180_000;
/** "…and why do you want to work remotely" this soon after a question extends that question. */
const EXTENSION_WINDOW_MS = 10_000;
/** Longest wait for the rest of a question that stopped mid-sentence. */
const MAX_HOLD_MS = 6_000;

/**
 * Buffers final transcript segments and emits a question when:
 *  - a segment ends with "?", or
 *  - the speaker pauses (the caller calls flush() after endpointDelay() ms without speech) and the buffer
 *    reads like a question.
 * A buffer that stops mid-sentence ("What would you do if") is held for the rest instead of being dropped.
 * Follow-ups ("Tell me more") carry the question they refer to, so they can be answered without a tap.
 */
export class QuestionDetector {
  private buffer = "";
  private bufferAt = 0;
  private lastEmitted = "";
  private lastEmittedAt = 0;
  private held = false;
  constructor(private now: () => number = () => Date.now()) {}

  push(finalText: string): EmittedQuestion | null {
    const t = normalize(finalText);
    if (!t) return null;
    if (!this.buffer) this.bufferAt = this.now();
    this.buffer = normalize(`${this.buffer} ${t}`);
    if (this.buffer.length > 1500) this.buffer = this.buffer.slice(-1500);
    if (/\?\s*$/.test(t)) return this.flush(true);
    return null;
  }

  /** True after flush() kept a question that stopped mid-sentence; call flush(true) after holdDelay(). */
  get holding(): boolean {
    return this.held && Boolean(this.buffer);
  }

  /**
   * How long to wait after the last speech before treating the buffer as finished: short for a complete
   * question, longer when it stopped mid-sentence, a normal pause otherwise.
   */
  endpointDelay(): number {
    if (!this.buffer) return 1300;
    if (endsMidSentence(this.buffer)) return 2200;
    const q = extractQuestion(this.buffer);
    return q?.level === "likely" ? 750 : 1300;
  }

  /** Extra wait for a held question before giving up on the rest of it. */
  holdDelay(): number {
    return 2500;
  }

  /** Call after a pause in speech. force: emit even if the speech stopped mid-sentence. */
  flush(force = false): EmittedQuestion | null {
    if (!force && this.buffer && endsMidSentence(this.buffer) && this.now() - this.bufferAt < MAX_HOLD_MS) {
      this.held = true;
      return null;
    }
    this.held = false;
    const q = extractQuestion(this.buffer);
    this.buffer = "";
    if (!q) return null;
    // Repeats from recogniser restarts: identical text, or nearly the same words within 20 seconds.
    const t = this.now();
    if (this.lastEmitted && (sameWords(q.text, this.lastEmitted) || (t - this.lastEmittedAt < 20000 && similar(q.text, this.lastEmitted)))) return null;
    const recent = this.lastEmitted && t - this.lastEmittedAt < FOLLOW_UP_WINDOW_MS ? this.lastEmitted : "";
    let out: EmittedQuestion = q;
    if (recent && refersBack(q.text)) {
      // "Tell me more" right after a question: answerable without a tap, because we know what it refers to.
      out = { ...q, kind: "follow-up", followUpOf: recent, level: "likely", score: Math.max(q.score, 0.6), reasons: ["is a follow-up to the previous question"] };
    } else if (recent && t - this.lastEmittedAt < EXTENSION_WINDOW_MS && /^(and|also|plus|or)\b/i.test(q.text)) {
      // "…and why do you want to work remotely": the interviewer added to the question just asked.
      out = { ...q, text: `${recent.replace(/[?.!]+$/, "")}, ${q.text.replace(/^(and|also|plus|or)\b[,\s]*/i, "and ")}` };
    }
    this.lastEmitted = out.text;
    this.lastEmittedAt = t;
    return out;
  }

  get pending(): string {
    return this.buffer;
  }

  reset() {
    this.buffer = "";
    this.held = false;
    this.lastEmitted = "";
    this.lastEmittedAt = 0;
  }
}

/**
 * True when "question" is most likely the candidate reading the suggested answer aloud: nearly all of
 * its words are in an answer that is on screen.
 */
export function isEchoOfAnswer(question: string, answers: string[]): boolean {
  const q = wordsOf(question).filter((w) => w.length > 2);
  if (q.length < 4) return false;
  return answers.some((answer) => {
    const a = new Set(wordsOf(answer));
    return q.filter((w) => a.has(w)).length / q.length >= 0.8;
  });
}

const wordsOf = (t: string) =>
  stripFillers(t)
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(um+|uh+|so|okay|ok|well|like)$/.test(w));
const sameWords = (a: string, b: string) => wordsOf(a).join(" ") === wordsOf(b).join(" ");
function similar(a: string, b: string): boolean {
  const wa = wordsOf(a);
  const wb = new Set(wordsOf(b));
  if (!wa.length || !wb.size) return false;
  const shared = new Set(wa.filter((w) => wb.has(w))).size;
  return shared / Math.max(new Set(wa).size, wb.size) >= 0.85;
}

/** Some Android recognisers re-send earlier final text inside later results. Return only the new part. */
export function dedupeFinal(previous: string, next: string): string {
  const p = previous.trim().toLowerCase();
  const n = next.trim();
  if (!p) return n;
  if (n.toLowerCase() === p) return "";
  if (n.toLowerCase().startsWith(p)) return n.slice(p.length).trim();
  // Some recognisers re-send the end of the previous result at the start of the next one.
  // Strip that overlap only when it is at least three words, so ordinary repeated words survive.
  const pw = p.split(/\s+/);
  const nw = n.split(/\s+/);
  const clean = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
  for (let k = Math.min(pw.length, nw.length - 1); k >= 3; k--) {
    const tail = pw.slice(-k).map(clean).join(" ");
    const head = nw.slice(0, k).map(clean).join(" ");
    if (tail === head) return nw.slice(k).join(" ");
  }
  return n;
}
