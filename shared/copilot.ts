// Fact-checking live copilot answers against the candidate's reviewed profile.
//
// How it works:
//  1. The profile is turned into numbered source lines (S1, S2…). The model must cite one for every claim.
//  2. Each cited claim is checked: the source must exist, the claim must share meaningful words with it,
//     and every number, year and proper name in the claim must appear in that source line.
//  3. Independently of the model's claims, the whole answer is scanned for numbers, years and proper names
//     that appear nowhere in the profile. Those are flagged.
//  4. Support is computed here, never taken from the model. "strong" requires verified claims and
//     zero unverified items.
// These are deterministic checks. They catch invented names, numbers and dates well, but they can't prove
// every responsibility is described accurately, so the UI always tells users to check before speaking.

import type {
  CopilotSuggestion,
  EvidenceSupport,
  ExtractResult,
  SourceLine,
  UnsupportedItem,
  VerifiedClaim,
} from "./types";

type Obj = Record<string, unknown>;
const o = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : {});
const s = (v: unknown, max = 1200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.map((x) => s(x, 300)).filter(Boolean).slice(0, max) : []);

const clip = (t: string, n = 220) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

/** Turns the reviewed profile into short numbered lines the model can cite. */
export function profileSources(p: ExtractResult): SourceLine[] {
  const c = p.candidate;
  const lines: string[] = [];
  if (c.headline) lines.push(`Headline: ${c.headline}`);
  if (c.summary) lines.push(`Summary: ${clip(c.summary, 300)}`);
  for (const e of c.experience) {
    const where = [e.role, e.organization].filter(Boolean).join(" at ");
    lines.push(`${where}${e.period ? ` (${e.period})` : ""}`);
    for (const h of e.highlights.slice(0, 6)) lines.push(`${where}: ${clip(h)}`);
  }
  for (let i = 0; i < c.skills.length; i += 8) lines.push(`Skills: ${c.skills.slice(i, i + 8).join(", ")}`);
  c.education.forEach((x) => lines.push(`Education: ${clip(x)}`));
  c.certifications.forEach((x) => lines.push(`Certification/training: ${clip(x)}`));
  c.projects.forEach((x) => lines.push(`Project: ${clip(x)}`));
  c.achievements.forEach((x) => lines.push(`Achievement: ${clip(x)}`));
  return lines.slice(0, 70).map((text, i) => ({ id: `S${i + 1}`, text }));
}

/** A compact view of the target job for prompts. */
export function jobSummary(p: ExtractResult): string {
  const j = p.job;
  const parts = [`Title: ${j.title}`, `Company: ${j.company}`];
  if (j.requiredSkills.length) parts.push(`Key skills: ${j.requiredSkills.slice(0, 6).join(", ")}`);
  if (j.responsibilities.length) parts.push(`Main duties: ${j.responsibilities.slice(0, 5).join("; ")}`);
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Entity extraction
// ---------------------------------------------------------------------------

const WORD_NUMBERS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  eleven: "11", twelve: "12", fifteen: "15", twenty: "20", thirty: "30", fifty: "50", hundred: "100",
  dozen: "12", isa: "1", dalawa: "2", tatlo: "3", apat: "4", lima: "5", anim: "6", pito: "7", walo: "8", siyam: "9", sampu: "10",
};

const norm = (t: string) => t.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
const numKey = (n: string) => n.replace(/[,\s]/g, "").replace(/\.0+$/, "");

/** Standalone numbers (not "Web3"), including percentages and plus signs. */
export function findNumbers(text: string): string[] {
  const out = [...text.matchAll(/(?<![A-Za-z0-9])\d[\d,]*(?:\.\d+)?(?:\s?%|k\b|\+)?(?![A-Za-z0-9])/gi)].map((m) => m[0].replace(/\s/g, ""));
  for (const m of text.toLowerCase().matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|fifty|hundred|dozen)\b/g)) {
    // "one of", "no one" etc. are not figures.
    const after = text.toLowerCase().slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 4);
    if (m[0] === "one" && /^ (of|on|who|thing|day)/.test(after)) continue;
    out.push(m[0]);
  }
  return out;
}

function numberKnown(n: string, haystackNumbers: Set<string>, haystack: string): boolean {
  const raw = n.replace(/[%+k]/gi, "");
  const key = WORD_NUMBERS[raw.toLowerCase()] ?? numKey(raw);
  if (haystackNumbers.has(key)) return true;
  // Word number written out in the profile too ("six") counts.
  const word = Object.entries(WORD_NUMBERS).find(([, v]) => v === key)?.[0];
  return word ? new RegExp(`\\b${word}\\b`).test(haystack) : false;
}

function numberSet(text: string): Set<string> {
  return new Set(findNumbers(text).map((n) => WORD_NUMBERS[n.replace(/[%+k]/gi, "").toLowerCase()] ?? numKey(n.replace(/[%+k]/gi, ""))));
}

// Capitalised words that are not names (English + common Filipino/Taglish function words).
const COMMON = new Set(
  (
    "i i'm i've i'd i'll im ive id me my we our us you your sure yes no yeah honestly that this these those there here when what why how where who which " +
    "in at on and but so then also as for with from to by of the a an it its it's if or because while after before during since about " +
    "monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december " +
    "english filipino taglish ama amas ai sa ako ko kami namin ang ng mga yung iyong noong nung kasi pero oo hindi doon dito bilang talaga siguro " +
    "ganun kaya para tapos actually basically mostly first second third next finally overall right okay ok great thanks thank"
  ).split(/\s+/),
);

/** Proper names (organisations, tools, places) that appear mid-sentence or as multi-word phrases. */
export function findNames(text: string): string[] {
  const out: string[] = [];
  const re = /(?:^|(?<=[\s("'“]))([A-Z][A-Za-z0-9&.'’+-]*(?:\s+[A-Z][A-Za-z0-9&.'’+-]*)*)/g;
  for (const m of text.matchAll(re)) {
    const phrase = m[1].replace(/[.'’]+$/, "").trim();
    const idx = m.index ?? 0;
    const before = text.slice(0, idx).trimEnd();
    const sentenceStart = before === "" || /[.!?:;—-]$/.test(before);
    const words = phrase.split(/\s+/);
    if (sentenceStart && words.length === 1) continue;
    const meaningful = words.filter((w) => !COMMON.has(w.toLowerCase().replace(/[.'’]+$/, "")));
    if (meaningful.length === 0) continue;
    out.push(meaningful.map((w) => w.replace(/[.'’]+$/, "")).join(" "));
  }
  return [...new Set(out)];
}

/** A name counts as known when every meaningful word of it appears in the text ("Harborlight Labs"). */
export function nameKnown(name: string, haystack: string): boolean {
  const h = norm(haystack);
  if (h.includes(norm(name))) return true;
  const words = name.split(/\s+/).map((w) => norm(w).replace(/[^a-z0-9ñ+#&-]/g, "")).filter((w) => w.length > 1);
  return words.length > 0 && words.every((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(h));
}

const CONTENT_STOP = new Set(
  "a an and the of to in for on at with by from as is are was were be been i my me we our you your it its this that or into over about across did do does have has had i'm i've i'd also very really just".split(
    " ",
  ),
);
const contentWords = (t: string) =>
  norm(t)
    .replace(/[^a-z0-9ñ+#\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ""))
    .filter((w) => w.length > 2 && !CONTENT_STOP.has(w));

const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "");

// Conservative heuristic: factual past/present actions need a source citation.
// Future intentions are not represented as completed experience.
const FACTUAL_ACTION = /\b(managed|led|built|created|trained|improved|increased|reduced|coordinated|handled|supported|organized|organised|delivered|launched|designed|developed|implemented|used|worked|prepared|reported|served|achieved|earned|completed|graduated|certified|oversaw|supervised|planned|executed|resolved|negotiated|communicated|collaborated|analysed|analyzed|maintained|monitored|tracked|wrote|produced|facilitated|moderated|owned|ran|conducted|processed|scheduled|assisted|mentored|guided|optimized|optimised|recruited|onboarded|comfortable with|familiar with|proficient in|experienced in|skilled in)\b/i;
const FUTURE_OR_INTENT = /\b(would|will|could|should|plan to|hope to|aim to|want to|would like to|would love to|am willing to|would be happy to|look forward to)\b/i;

function sentenceClaimsAreCovered(sentence: string, claims: { text: string; source: string }[]): boolean {
  const sentenceWords = contentWords(sentence).map(stem);
  if (sentenceWords.length < 3) return true;
  const claimWords = new Set(claims.flatMap((claim) => contentWords(claim.text).map(stem)));
  if (claimWords.size === 0) return false;
  const matched = sentenceWords.filter((word) => claimWords.has(word)).length;
  return matched / sentenceWords.length >= 0.34;
}

// ---------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------

export interface VerifyInput {
  answer: string;
  claims: { text: string; source: string }[];
  question: string;
  profile: ExtractResult;
  sources?: SourceLine[];
}

export interface VerifyResult {
  verified: VerifiedClaim[];
  unsupported: UnsupportedItem[];
  evidence: string[];
  support: EvidenceSupport;
}

export function verifyAnswer(input: VerifyInput): VerifyResult {
  const sources = input.sources ?? profileSources(input.profile);
  const byId = new Map(sources.map((x) => [x.id.toUpperCase(), x]));
  const profileText = norm(sources.map((x) => x.text).join(" \n "));
  const profileNums = numberSet(profileText);
  const question = norm(input.question);
  const job = input.profile.job;
  // The target company and title may be named when talking about the role itself.
  const allowedJobNames = norm([job.company, job.title].join(" ").replace(/\(fictional\)/g, ""));
  const jobText = norm(
    [job.company, job.title, job.location, ...job.responsibilities, ...job.qualifications, ...job.requiredSkills, ...job.niceToHave].join(" "),
  );

  const verified: VerifiedClaim[] = [];
  const unsupported: UnsupportedItem[] = [];

  for (const c of input.claims) {
    const text = c.text.trim();
    if (!text) continue;
    if (!sentenceClaimsAreCovered(text, [{ text: input.answer, source: "answer" }])) {
      unsupported.push({ text, kind: "claim", reason: "This cited claim does not match the wording of the suggested answer." });
      continue;
    }
    const src = byId.get(c.source.trim().toUpperCase());
    if (!src) {
      unsupported.push({ text, kind: "claim", reason: c.source ? "Cites a line that isn't in your profile." : "No line in your profile supports this." });
      continue;
    }
    const srcText = norm(src.text);
    const srcNums = numberSet(srcText);
    const badNum = findNumbers(text).find((n) => !numberKnown(n, srcNums, srcText));
    const badName = findNames(text).find((n) => !nameKnown(n, srcText) && !nameKnown(n, profileText) && !nameKnown(n, allowedJobNames));
    const cw = contentWords(text);
    const sw = new Set(contentWords(src.text).map(stem));
    const overlap = cw.length ? cw.filter((w) => sw.has(stem(w))).length / cw.length : 0;
    if (badNum) unsupported.push({ text, kind: /^(19|20)\d\d$/.test(badNum) ? "date" : "number", reason: `"${badNum}" isn't in the cited line (${src.id}).` });
    else if (badName) unsupported.push({ text, kind: "name", reason: `"${badName}" isn't in your profile.` });
    else if (overlap < 0.34) unsupported.push({ text, kind: "claim", reason: `The cited line (${src.id}) doesn't say this.` });
    else verified.push({ text, sourceId: src.id, sourceText: src.text });
  }

  // Require source citations for factual past/present actions that the model omitted from claims.
  const factualSentences = input.answer
    .replace(/\[[^\]]*\]/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.trim())
    .filter((x) => x && FACTUAL_ACTION.test(x) && !FUTURE_OR_INTENT.test(x));
  for (const sentence of factualSentences) {
    if (!sentenceClaimsAreCovered(sentence, input.claims) && !unsupported.some((u) => norm(u.text) === norm(sentence))) {
      unsupported.push({ text: sentence, kind: "claim", reason: "This factual sentence has no matching source-backed claim. Check it or add evidence to your profile." });
    }
  }

  // Independent scan of the whole answer: nothing the model forgot to declare slips through.
  // [Bracketed placeholders] are instructions to the candidate, not claims, so they're skipped.
  const scanText = input.answer.replace(/\[[^\]]*\]/g, " ");
  const flagged = new Set(unsupported.map((u) => norm(u.text)));
  for (const n of findNumbers(scanText)) {
    const bare = n.replace(/[%+k]/gi, "");
    if (numberKnown(n, profileNums, profileText) || question.includes(norm(bare))) continue;
    const key = `#${n}`;
    if (flagged.has(key)) continue;
    flagged.add(key);
    unsupported.push({ text: n, kind: /^(19|20)\d\d$/.test(bare) ? "date" : "number", reason: "This figure doesn't appear in your profile." });
  }
  for (const name of findNames(scanText)) {
    const n = norm(name);
    if (unsupported.some((u) => norm(u.reason).includes(`"${n}"`))) continue; // already flagged inside a claim
    if (nameKnown(name, profileText) || nameKnown(name, question) || nameKnown(name, allowedJobNames)) continue;
    const key = `@${n}`;
    if (flagged.has(key)) continue;
    flagged.add(key);
    unsupported.push(
      nameKnown(name, jobText)
        ? { text: name, kind: "job-only", reason: "This comes from the job posting, not your profile. Don't present it as your experience." }
        : { text: name, kind: "name", reason: "This name doesn't appear in your profile." },
    );
  }

  const evidence = [...new Set(verified.map((v) => v.sourceText))];
  const support: EvidenceSupport =
    verified.length === 0 ? "none" : unsupported.length === 0 ? "strong" : "partial";
  return { verified, unsupported, evidence, support };
}

/** Parses the model's JSON and runs verification. The model's own view of support is ignored. */
export function normalizeSuggestion(raw: unknown, profile: ExtractResult, askedQuestion: string, sources?: SourceLine[]): CopilotSuggestion {
  const r = o(raw);
  const answer = s(r.answer, 900);
  const claims = (Array.isArray(r.claims) ? r.claims : [])
    .map((c) => ({ text: s(o(c).text, 400), source: s(o(c).source, 10) }))
    .filter((c) => c.text)
    .slice(0, 8);
  const v = verifyAnswer({ answer, claims, question: askedQuestion, profile, sources });
  let missing = s(r.missingEvidence, 500);
  if (v.support === "none" && !missing) missing = "Nothing in your profile directly supports this answer. Check it before you say it.";
  let alternative = s(r.alternative, 700);
  const alternativeClaims = (Array.isArray(r.alternativeClaims) ? r.alternativeClaims : [])
    .map((c) => ({ text: s(o(c).text, 400), source: s(o(c).source, 10) }))
    .filter((c) => c.text)
    .slice(0, 8);
  // An alternative is shown only if its factual statements are source-backed too.
  if (alternative) {
    const alt = verifyAnswer({ answer: alternative, claims: alternativeClaims, question: askedQuestion, profile, sources });
    if (alt.unsupported.length || (FACTUAL_ACTION.test(alternative) && alt.verified.length === 0)) alternative = "";
  }
  return {
    question: s(r.question, 600) || askedQuestion,
    answer,
    keyPoints: list(r.keyPoints, 3),
    verified: v.verified,
    unsupported: v.unsupported,
    evidence: v.evidence,
    missingEvidence: missing,
    support: v.support,
    alternative: v.support === "strong" ? "" : alternative,
  };
}
