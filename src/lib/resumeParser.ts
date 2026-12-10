// Reads a resume's text into a structured profile, on the device. It only copies what the resume says:
// it never guesses a title, an employer, a date or a skill level. Anything it can't place stays out,
// and the person reviews every field before using it.

import type { CandidateProfile, ExperienceItem } from "../../shared/types";

export type SectionKey = "summary" | "experience" | "skills" | "education" | "certifications" | "projects" | "achievements" | "ignore" | "other";

const HEADINGS: [SectionKey, RegExp][] = [
  ["summary", /^(professional |career |personal )?(summary|profile|objective|statement|overview)$|^(career|job) objective$|^about( me)?$|^professional profile$/],
  ["experience", /^((work|professional|employment|job|relevant|career|freelance|practical|volunteer|internship|work and volunteer|related) )?(experience|experiences|history|background)$|^employment( history)?$|^work( history)?$|^internships?$|^volunteer( work)?$|^(ojt|on[- ]the[- ]job training)$|^experience (and|&) projects$/],
  ["skills", /^((key|core|technical|hard|soft|relevant|professional|computer|digital) )?(skills|competencies|proficiencies)$|^skills? (and|&) (tools|abilities|expertise|software)$|^tools( (and|&) (software|platforms|apps))?$|^software( skills)?$|^areas of expertise$|^expertise$|^technical proficiency$|^skill set$/],
  ["education", /^(educational |academic )?(background|attainment|qualifications?)$|^education( (and|&) training)?$|^academic history$/],
  ["certifications", /^(licenses?|certifications?|certificates?|credentials)( (and|&) (certifications?|licenses?|trainings?))?$|^(trainings?|seminars?|courses?)( (and|&) (seminars?|trainings?|workshops?|certifications?))?( attended| completed)?$|^professional development$|^workshops?$/],
  ["projects", /^((personal|practice|academic|key|selected|portfolio|capstone|sample) )?projects?$|^portfolio$/],
  ["achievements", /^(achievements?|awards?|honou?rs?|accomplishments?|recognitions?)( (and|&) (awards?|recognitions?|honou?rs?|achievements?))?$/],
  ["ignore", /^(character |professional )?references?$|^personal (information|data|details|background)$|^contact( (information|details))?$|^languages?( spoken)?$|^(interests|hobbies)( (and|&) (interests|hobbies))?$|^declaration$|^availability$/],
];

const BULLET = /^\s*(?:[•●▪◦‣∙·*➢➤►▶✓✔-]|–|—|\d{1,2}[.)])\s+/;
const PLACEHOLDER_ONLY = /^(\s*\[(NAME|EMAIL|PHONE|LINK|HANDLE|ADDRESS|ID|REDACTED)\]\s*[|,•·/-]?\s*)+$/;
const CONTACT_LINE = /\[(EMAIL|PHONE|LINK|HANDLE|ADDRESS)\]|^(e-?mail|phone|mobile|contact( no\.?| number)?|address|linkedin|portfolio|website)\s*[:\-–]/i;

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const POINT = `(?:${MONTH}\\s*,?\\s*(?:19|20)\\d{2}|\\d{1,2}\\/(?:19|20)?\\d{2,4}|(?:19|20)\\d{2})`;
const END = `(?:${POINT}|present|current|now|to date|ongoing)`;
/** "Jan 2021 – Present", "2019-2021", "06/2018 to 05/2020", or a single "2022". */
export const DATE_RANGE = new RegExp(`\\(?\\s*${POINT}\\s*(?:-|–|—|to|until|hanggang)\\s*${END}\\s*\\)?|\\(?\\s*${MONTH}\\s*(?:-|–|—|to)\\s*${MONTH}\\s*,?\\s*(?:19|20)\\d{2}\\s*\\)?|\\(?\\s*${POINT}\\s*\\)?`, "i");

const ROLE_WORDS = /\b(assistant|va|specialist|manager|representative|rep|csr|agent|officer|intern|coordinator|associate|staff|clerk|developer|designer|writer|editor|analyst|teacher|tutor|instructor|freelancer|consultant|supervisor|lead|leader|head|engineer|cashier|crew|encoder|admin|administrator|secretary|receptionist|accountant|bookkeeper|marketer|moderator|setter|volunteer|trainee|technician|nurse|sales|strategist|researcher|creator|photographer|videographer|manager|owner|founder|president|member|treasurer|programmer|tester|support|operator|dispatcher|planner|scheduler|transcriptionist|translator|copywriter|recruiter|sourcer|ojt|apprentice|helper|server|barista|waiter|waitress|driver|bagger|promodiser|merchandiser)\b/i;
const ORG_WORDS = /\b(inc|corp|corporation|company|co|ltd|llc|llp|plc|university|college|school|academy|institute|bpo|solutions|services|group|agency|foundation|hospital|clinic|store|shop|center|centre|bank|studio|enterprises?|trading|international|global|philippines|ph|freelance|self[- ]employed|upwork|onlinejobs|fiverr|outsourcing|partners|consulting|marketing|media|digital|technologies|tech|systems|resorts?|hotel|restaurant|cafe|mall|market|cooperative|government|city|municipal|department|office|ngo|church|association|organization|organisation|club|ventures|holdings|labs?|ecommerce|e-commerce)\b\.?/i;
/** A degree or school level: a new one starts a new education entry. Schools alone ("University of …") don't. */
const DEGREE = /\b(bachelor|bs|ba|ab|bsba|bsit|bscs|bsed|beed|bsn|bsa|master|ms|ma|mba|phd|doctor(ate)?|associate|diploma|senior high|junior high|high school|secondary|elementary|primary|vocational|tesda|nc ?(i{1,3}|iv)|certificate in|undergraduate)\b/i;

const clean = (line: string) => line.replace(BULLET, "").replace(/\s+/g, " ").replace(/^[\s|,;:•·-]+|[\s|,;•·-]+$/g, "").trim();
const isBullet = (line: string) => BULLET.test(line);

const PRESENT_VERBS = new Set("manage update draft handle create prepare answer assist schedule organize organise monitor track process coordinate design edit write respond maintain support research encode conduct provide perform review post plan develop lead train resolve ensure deliver help use build run make set keep send check file book take follow communicate collaborate generate analyze analyse compile record upload publish moderate engage reply sort clean input enter verify audit reconcile invoice collect sell close call email oversee supervise implement optimize optimise launch increase reduce improve grow achieve exceed transcribe translate proofread format source recruit screen onboard teach tutor serve greet assemble inspect test fix install configure migrate automate curate film shoot photograph illustrate animate brainstorm present negotiate".split(" "));

export const IRREGULAR_PAST = /^(led|built|wrote|made|ran|grew|won|kept|sent|set|drew|taught|sold|met|did|took|gave|held|got|began|chose|found|brought|bought|thought|spent|paid|lost|told|read|put|cut)$/i;

/** True when a resume line starts with an action verb ("Handled…", "Manage…"), so "I" or "you" can go in front of it. */
export function startsWithVerb(line: string): boolean {
  const word = (line.trim().split(/\s+/)[0] ?? "").replace(/[^A-Za-z]/g, "").toLowerCase();
  if (!word) return false;
  return (/ed$/.test(word) && word.length > 3) || IRREGULAR_PAST.test(word) || PRESENT_VERBS.has(word) || (/s$/.test(word) && PRESENT_VERBS.has(word.slice(0, -1))) || (/es$/.test(word) && PRESENT_VERBS.has(word.slice(0, -2)));
}
const cap = (items: string[], n: number, len = 220) => items.map((x) => (x.length > len ? `${x.slice(0, len - 1).trim()}…` : x)).filter(Boolean).slice(0, n);
const uniq = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((x) => {
    const k = x.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** Which section a line starts, if it is a heading. "Skills: Canva, Excel" is a heading with content. */
export function headingOf(line: string): { key: SectionKey; rest: string } | null {
  const raw = line.replace(BULLET, "").trim();
  if (!raw || raw.length > 60) {
    const m = raw.match(/^([A-Za-z &/]{3,40})\s*:\s*(.+)$/);
    if (!m) return null;
    const key = keyFor(m[1]);
    return key && key !== "summary" && key !== "experience" ? { key, rest: m[2] } : null;
  }
  const inline = raw.match(/^([A-Za-z &/]{3,40})\s*:\s*(.+)$/);
  if (inline) {
    const key = keyFor(inline[1]);
    if (key && key !== "summary" && key !== "experience") return { key, rest: inline[2] };
  }
  const key = keyFor(raw.replace(/[:\s]+$/, ""));
  return key ? { key, rest: "" } : null;
}

function keyFor(label: string): SectionKey | null {
  const value = label.toLowerCase().replace(/[^a-z& -]/g, " ").replace(/\s+/g, " ").trim();
  if (!value || value.split(" ").length > 6) return null;
  for (const [key, re] of HEADINGS) if (re.test(value)) return key;
  return null;
}

/** Splits a line into the text and the date range in it ("Jan 2021 – Present"). */
export function splitPeriod(line: string): { text: string; period: string } {
  const m = line.match(DATE_RANGE);
  if (!m) return { text: line, period: "" };
  const period = m[0].replace(/[()]/g, "").replace(/\s+/g, " ").replace(/\s*(-|–|—)\s*/g, " – ").trim();
  const text = (line.slice(0, m.index) + " " + line.slice((m.index ?? 0) + m[0].length)).replace(/\s+/g, " ").replace(/^[\s|,;:•·–—-]+|[\s|,;:•·–—-]+$/g, "").trim();
  return { text, period };
}

/** "Customer Service Representative | Teleperformance" → role and organisation, in either order. */
export function roleAndOrg(header: string[]): { role: string; organization: string } {
  const parts = header
    .flatMap((h) => h.split(/\s+(?:\||@|—|–|-)\s+|\s+at\s+(?=[A-Z0-9])|\s*\|\s*/))
    .map((p) => p.replace(/^[\s,;:]+|[\s,;:]+$/g, "").trim())
    .filter((p) => p && p.length <= 120);
  if (!parts.length) return { role: "", organization: "" };
  if (parts.length === 1) {
    // "Virtual Assistant, ABC Trading" in one piece.
    const comma = parts[0].split(/,\s+/);
    if (comma.length >= 2 && (ROLE_WORDS.test(comma[0]) || ORG_WORDS.test(comma.slice(1).join(", ")))) return { role: comma[0], organization: comma.slice(1).join(", ") };
    return ROLE_WORDS.test(parts[0]) || !ORG_WORDS.test(parts[0]) ? { role: parts[0], organization: "" } : { role: "", organization: parts[0] };
  }
  // The part that sounds most like a job title is the role; the most organisation-like other part is the employer.
  const count = (re: RegExp, p: string) => (p.match(new RegExp(re.source, "gi")) ?? []).length;
  const score = (p: string) => count(ROLE_WORDS, p) - count(ORG_WORDS, p);
  let roleIdx = 0;
  parts.forEach((p, i) => { if (score(p) > score(parts[roleIdx])) roleIdx = i; });
  if (count(ROLE_WORDS, parts[roleIdx]) === 0 && parts.every((p) => count(ROLE_WORDS, p) === 0)) roleIdx = 0;
  const others = parts.filter((_, i) => i !== roleIdx);
  const organization = others.reduce((best, p) => (count(ORG_WORDS, p) > count(ORG_WORDS, best) ? p : best), others[0] ?? "");
  return { role: parts[roleIdx], organization };
}

/** A line continues the bullet above it when it starts in lower case, is indented, or the bullet stops mid-phrase. */
function wraps(raw: string, text: string, previous: string): boolean {
  return /^[a-z(]/.test(text) || /^\s{2,}\S/.test(raw) || /(,|\b(and|or|with|to|of|the|for|in|on|at|a|an|by|from))$/i.test(previous.trim());
}

interface Block {
  header: string[];
  bullets: string[];
}

/** Groups section lines into entries: a few header lines (title, place, dates) and their bullet points. */
function blocks(lines: string[]): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  // A blank line usually ends an entry, but some files put one after every line: decide when the next line arrives.
  let gap = false;
  for (const raw of lines) {
    if (raw === "") {
      gap = true;
      continue;
    }
    const text = clean(raw);
    if (!text) continue;
    const bullet = isBullet(raw);
    const longSentence = text.length > 110 || (/[.!]$/.test(text) && text.split(" ").length > 9);
    // PDFs often drop the bullet glyph, so a verb-led line with ordinary words after an entry's dates is a bullet ("Answered 60+ tickets a day…").
    // Title-case lines such as "Certified Virtual Assistant" stay headers.
    const datedOrStarted = !!cur && (cur.bullets.length > 0 || cur.header.some((h) => splitPeriod(h).period !== ""));
    const actionLine = datedOrStarted && startsWithVerb(text) && /\s[a-z0-9]/.test(text) && splitPeriod(text).period === "";
    if (gap && cur && !bullet && !actionLine && (cur.bullets.length || cur.header.length >= 2)) cur = null;
    gap = false;
    if (bullet || (cur && cur.header.length > 0 && (longSentence || actionLine))) {
      if (!cur) {
        cur = { header: [], bullets: [] };
        out.push(cur);
      }
      if (!bullet && cur.bullets.length && wraps(raw, text, cur.bullets[cur.bullets.length - 1])) cur.bullets[cur.bullets.length - 1] += ` ${text}`;
      else cur.bullets.push(text);
      continue;
    }
    if (cur && cur.bullets.length && wraps(raw, text, cur.bullets[cur.bullets.length - 1])) {
      cur.bullets[cur.bullets.length - 1] += ` ${text}`;
      continue;
    }
    const onlyDate = splitPeriod(text).text === "";
    if (!cur || cur.bullets.length > 0 || (cur.header.length >= 3 && !onlyDate)) {
      cur = { header: [text], bullets: [] };
      out.push(cur);
    } else {
      cur.header.push(text);
    }
  }
  return out;
}

export function parseExperience(lines: string[]): ExperienceItem[] {
  const items: ExperienceItem[] = [];
  for (const b of blocks(lines)) {
    let period = "";
    const header = b.header
      .map((h) => {
        const s = splitPeriod(h);
        if (s.period && !period) period = s.period;
        return s.text;
      })
      .filter(Boolean);
    const { role, organization } = roleAndOrg(header.slice(0, 3));
    const extra = header.slice(3);
    const highlights = cap(uniq([...extra, ...b.bullets]).filter((h) => h.length > 3), 8);
    if (!role && !organization) {
      // Bullets without a title belong to the entry above them.
      if (items.length && highlights.length) items[items.length - 1].highlights = cap([...items[items.length - 1].highlights, ...highlights], 8);
      continue;
    }
    items.push({ role: cap([role], 1, 120)[0] ?? "", organization: cap([organization], 1, 120)[0] ?? "", period, highlights });
  }
  return items.slice(0, 12);
}

export function parseEducation(lines: string[]): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  const flush = () => {
    if (cur.length) out.push(cur.join(", ").replace(/,\s*,/g, ","));
    cur = [];
  };
  for (const raw of lines) {
    if (raw === "") { flush(); continue; }
    const text = clean(raw);
    if (!text) continue;
    const { text: rest, period } = splitPeriod(text);
    const startsEntry = DEGREE.test(text) && cur.some((c) => DEGREE.test(c)) && !/^(major|minor|strand|track)\b/i.test(text);
    if (startsEntry) flush();
    if (rest) cur.push(rest);
    if (period) cur.push(`(${period})`);
  }
  flush();
  return cap(out.map((e) => e.replace(/,\s*\(/g, " (")), 8);
}

function listItems(lines: string[]): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    if (raw === "") continue;
    const text = clean(raw);
    if (!text) continue;
    if (!isBullet(raw) && out.length && /^[a-z(]/.test(text)) out[out.length - 1] += ` ${text}`;
    else out.push(text);
  }
  return out;
}

export function parseSkills(lines: string[]): string[] {
  const items = lines
    .filter(Boolean)
    .flatMap((line) => {
      const text = clean(line);
      // "Tools: Canva, Trello" → the items after the label.
      const body = /^[A-Za-z &/]{2,30}:\s*\S/.test(text) ? text.replace(/^[^:]+:\s*/, "") : text;
      return body.split(/\s*[,;|•·]\s*|\s+\/\s+|\s{2,}/);
    })
    .map((s) => s.replace(/^(and|&)\s+/i, "").replace(/[.]$/, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 48 && s.split(" ").length <= 6 && !/^\[.*\]$/.test(s));
  return uniq(items).slice(0, 40);
}

/** Lines that look like a person's name at the top of a resume: 2–4 capitalised words, no digits. */
const looksLikeName = (line: string) => line.length <= 40 && /^[A-ZÑ][A-Za-zÑñ.'-]+(\s+[A-ZÑ][A-Za-zÑñ.'-]*){1,3}$/.test(line) && !ROLE_WORDS.test(line) && !ORG_WORDS.test(line);

export interface ParsedResume {
  profile: CandidateProfile;
  /** Which sections were found, for the "what we found" summary. */
  found: SectionKey[];
}

export function parseResume(text: string): ParsedResume {
  const rawLines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, "")).slice(0, 800);
  const sections: Record<SectionKey, string[]> = { summary: [], experience: [], skills: [], education: [], certifications: [], projects: [], achievements: [], ignore: [], other: [] };
  const found = new Set<SectionKey>();
  let current: SectionKey = "other";
  const top: string[] = [];
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      sections[current].push("");
      continue;
    }
    if (PLACEHOLDER_ONLY.test(trimmed)) continue;
    const h = headingOf(trimmed);
    if (h) {
      current = h.key;
      found.add(h.key);
      if (h.rest) sections[current].push(h.rest);
      continue;
    }
    if (current === "other" && !found.size) top.push(trimmed);
    sections[current].push(line);
  }

  const topLines = top.map(clean).filter((l) => l && !CONTACT_LINE.test(l) && !PLACEHOLDER_ONLY.test(l) && !looksLikeName(l) && !/^(resume|curriculum vitae|cv)$/i.test(l));
  const experience = parseExperience(sections.experience);
  let headline = topLines.find((l) => l.length <= 110 && !/[.!?]$/.test(l)) ?? "";
  const summaryLines = listItems(sections.summary);
  let summary = summaryLines.join(" ").replace(/\s+/g, " ").slice(0, 1200);
  if (!summary) {
    // A paragraph at the top, before any heading, is the summary.
    const para = topLines.filter((l) => l !== headline && (l.length > 80 || /[.!?]$/.test(l)));
    summary = para.join(" ").slice(0, 1200);
  }
  if (!headline && experience[0]?.role) headline = experience[0].role;

  return {
    profile: {
      headline: headline.slice(0, 180),
      summary,
      experience,
      skills: parseSkills(sections.skills),
      education: parseEducation(sections.education),
      certifications: cap(uniq(listItems(sections.certifications)), 15),
      projects: cap(uniq(listItems(sections.projects)), 12),
      achievements: cap(uniq(listItems(sections.achievements)), 12),
    },
    found: [...found].filter((k) => k !== "ignore"),
  };
}
