// The quick answer, made in the browser from the person's own profile, in a few milliseconds.
// It never invents employers, clients, titles, years or results: anything it doesn't know becomes a
// [bracketed prompt] for the person to fill with the truth. Practice work is always called practice.

import type { AnswerStyle, CopilotSuggestion, ExtractResult, Language } from "../../shared/types";
import { profileSources } from "../../shared/copilot";

const words = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((word) => word.length > 2);
const STOP = new Set("tell me about yourself can you could would should what when where why how have has had the a an and or for from with that this your you our are was were do did does is it to of in on as i my we they them their please explain describe experience handle manage work role job client question more give example".split(" "));
const shorten = (text: string) => text.replace(/\s+/g, " ").trim();
const PLACEHOLDER = /^(please (write|add)|not stated)/i;

/** Words that mark practice, study or volunteer work, as opposed to paid work for a real client. */
const PRACTICE = /\b(practice|practise|fictional|sample|self-initiated|personal project|course|training|bootcamp|capstone|mock|volunteer|school|portfolio piece|exercise)\b/i;

export interface ProfileFacts {
  /** Speakable example sentences, best match first: "In a practice project, I organised…". */
  examples: string[];
  /** The exact profile lines used (shown as evidence). */
  evidence: string[];
  /** True when every experience entry is practice/study (no paid client work in the profile). */
  practiceOnly: boolean;
  /** True when the profile has at least one non-practice experience entry. */
  hasPaidWork: boolean;
}

function lowerFirst(text: string): string {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

/** Turns a profile line into a sentence a person can say: "In my practice project at X, I organised…". */
function speakable(line: string, profile: ExtractResult): string {
  const exp = profile.candidate.experience.find((e) => {
    const where = [e.role, e.organization].filter(Boolean).join(" at ");
    return where && line.startsWith(`${where}: `);
  });
  if (exp) {
    const where = [exp.role, exp.organization].filter(Boolean).join(" at ");
    const what = line.slice(where.length + 2).replace(/\.$/, "");
    const org = exp.organization ? exp.organization.replace(/\s*\((fictional|sample)[^)]*\)/i, "") : "";
    if (PRACTICE.test(`${exp.role} ${exp.organization}`)) return `In a practice project${org ? ` for ${org}, a sample business` : ""}, I ${lowerFirst(what)}`;
    return `As ${/^[aeiou]/i.test(exp.role) ? "an" : "a"} ${exp.role}${org ? ` at ${org}` : ""}, I ${lowerFirst(what)}`;
  }
  const m = line.match(/^(Project|Achievement|Certification\/training|Education|Skills|Summary|Headline): (.*)$/);
  if (!m) return line.replace(/\.$/, "");
  const [, kind, rest] = m;
  const text = rest.replace(/\.$/, "");
  if (kind === "Project") return PRACTICE.test(text) ? `In a practice project, ${lowerFirst(text.replace(/\s*\((fictional|sample)\)/i, ""))}` : `One project I worked on: ${text}`;
  if (kind === "Certification/training") return `I completed training in ${text}`;
  if (kind === "Education") return `I studied ${text}`;
  if (kind === "Skills") return `I have practised ${text}`;
  if (kind === "Achievement") return text;
  return text;
}

/** The profile lines that best match the question, as evidence and as speakable sentences. */
export function profileFacts(profile: ExtractResult, question: string, limit = 3): ProfileFacts {
  const sources = profileSources(profile);
  const qWords = new Set(words(question).filter((word) => !STOP.has(word)));
  const ranked = sources
    .map((source, index) => {
      const overlap = words(source.text).filter((word) => qWords.has(word)).length;
      const isHighlight = /: /.test(source.text) && !/^(Headline|Summary|Skills|Education|Certification)/.test(source.text);
      return { source, score: overlap * 3 + (isHighlight ? 0.4 : 0) - index * 0.001 };
    })
    .sort((a, b) => b.score - a.score);
  const experienceQuestion = /experience|worked|handled|project|responsibilit|example|previous|before/i.test(question);
  const usable = ranked.filter((item) => !PLACEHOLDER.test(item.source.text.replace(/^[^:]+: /, "")));
  const filtered = experienceQuestion ? usable.filter((item) => !/^(Headline|Summary|Skills|Education|Certification)/i.test(item.source.text)) : usable;
  let picked = filtered.filter((item) => item.score > 0.3).slice(0, limit).map((item) => item.source.text);
  if (!picked.length) picked = filtered.filter((item) => / at .*: |^Project: |^Achievement: /.test(item.source.text)).slice(0, limit).map((item) => item.source.text);
  const evidence = [...new Set(picked)];
  const exp = profile.candidate.experience.filter((e) => e.role || e.organization);
  const practice = exp.filter((e) => PRACTICE.test(`${e.role} ${e.organization}`));
  return {
    evidence,
    examples: evidence.map((line) => speakable(line, profile)),
    practiceOnly: exp.length > 0 && practice.length === exp.length,
    hasPaidWork: exp.length > practice.length,
  };
}

const ROLE_END = /\b(assistant|va|specialist|manager|coordinator|admin|administrator|agent|representative|rep|designer|writer|editor|bookkeeper|developer|analyst|strategist|marketer|setter|officer|clerk|associate|freelancer|professional)$/i;
const BRANDS = /^(Shopify|Amazon|Etsy|eBay|Lazada|Shopee|Google|Canva|QuickBooks|Xero|HubSpot|Facebook|Instagram|TikTok|LinkedIn|Zoom|Excel|Sheets|Docs|Notion|Asana|Trello|ClickUp|Slack|WordPress|Gmail|Outlook|Zendesk|Gorgias|Freshdesk|Calendly|Airtable|Zapier|Pinterest|YouTube|Microsoft|Word|PowerPoint|CRM|SEO|VA|US|UK|PH)$/;
/** Lower-cases words that are only capitalised as a title ("Virtual Assistant"), keeping names ("Google Sheets", "VA"). */
const casual = (item: string) => item.split(/(\s+)/).map((word) => (BRANDS.test(word.replace(/[^\w]/g, "")) || /^[A-Z0-9]{2,}$/.test(word) || /[a-z][A-Z]/.test(word) ? word : word.toLowerCase())).join("");
/** "A, B and C" from the first three skills. */
export function skillList(skills: string[]): string {
  const items = skills.filter((skill) => skill && !PLACEHOLDER.test(skill)).slice(0, 3).map(casual);
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
/** "I'm a beginner virtual assistant, focusing on e-commerce support." from "Beginner Virtual Assistant · E-commerce Support". */
export function introLine(headline: string): string {
  if (!headline || PLACEHOLDER.test(headline)) return "I'm focusing on [the kind of VA work you do].";
  const [first, ...rest] = headline.split(/\s*[·|•–—]\s*|\s+-\s+/).map((part) => part.trim()).filter(Boolean);
  const focus = rest.map(casual).join(" and ");
  if (ROLE_END.test(first)) {
    const role = casual(first.replace(/^(an?|the)\s+/i, ""));
    const article = /^[aeiou]/i.test(role) ? "an" : "a";
    return `I'm ${article} ${role}${focus ? `, focusing on ${focus}` : ""}.`;
  }
  return `I'm focusing on ${casual(first)}${focus ? ` and ${focus}` : ""}.`;
}

const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/** What kind of follow-up this is, judged from its wording. */
function followUpKind(question: string): "example" | "result" | "more" {
  if (/example|instance|specific|time when/i.test(question)) return "example";
  if (/result|outcome|turn out|go\b|end\b|happen/i.test(question)) return "result";
  return "more";
}

function buildEnglish(question: string, profile: ExtractResult, f: ProfileFacts, followUpOf?: string): string {
  const q = question.toLowerCase();
  const c = profile.candidate;
  const ex = f.examples;
  const skills = skillList(c.skills);
  const honestStart = f.practiceOnly ? "I don't have paid client experience yet, so I'll be honest about that. " : "";

  if (followUpOf) {
    const kind = followUpKind(question);
    if (kind === "example") {
      return ex[0]
        ? `Sure. ${sentence(ex[0])} My part was [what you personally did], and I checked it by [how you checked the work]. ${f.practiceOnly ? "It was practice, not paid work, but it shows how I work." : "The result was [the real result]."}`
        : "Sure. [Describe one real situation: what needed to be done, the steps you took, and how it ended.] If it was practice or a course task, I'd say so.";
    }
    if (kind === "result") return "The result was [the real outcome, in one sentence]. What I learned was [one lesson], and next time I would [one improvement].";
    return ex[1]
      ? `To add a bit more: ${sentence(ex[1])} I like to work step by step, check my work, and ask early when something is unclear.`
      : `To add a bit more: I work step by step, check my work before I hand it over, and ask early when something is unclear. [Add one more true detail.]`;
  }

  if (/\btell (me|us) (a (little|bit) |a little bit |more )?(more )?about yourself|\babout yourself\b|\bintroduce yourself|\bdescribe yourself|\bwalk (me|us) through your (background|experience|resume|cv)/.test(q)) {
    return `${introLine(c.headline)} ${f.practiceOnly ? "I'm new to paid client work, so I've been building my skills through practice projects." : ""} ${ex[0] ? sentence(ex[0]) : "[One true example of your work or practice.]"} ${skillList(c.skills) ? `My main skills are ${skillList(c.skills)}.` : ""} I'm applying because [your genuine reason].`.replace(/\s+/g, " ");
  }
  if (/strength|good at|best skill|what are you best/.test(q)) {
    return `One of my strengths is ${c.skills[0] ? casual(c.skills[0]) : "[one skill you can show]"}. ${ex[0] ? `For example: ${lowerFirst(sentence(ex[0]))}` : "[A short example that shows it.]"} I also check my work carefully and ask questions early.`;
  }
  if (/weakness|weak point|\bimprove\b|development area/.test(q)) {
    return "One thing I'm improving is [a real skill or habit]. I'm working on it by [what you practise], and I check my progress by [how you measure it]. I'm happy to get feedback and use it.";
  }
  if (/how long|years? of experience|how many years|how much experience/.test(q)) {
    return `I have [your accurate length of experience] doing [the specific task]. ${f.practiceOnly ? "So far it has been practice and training, not paid client work. " : ""}A good example is ${ex[0] ? lowerFirst(sentence(ex[0])) : "[one true work, school, volunteer or practice example]."}`;
  }
  if (/previous experience|past experience|work experience|your experience|experience (with|in|do you have)|have you (worked|used|done)|worked with|handled/.test(q)) {
    return ex[0]
      ? `${honestStart}${sentence(ex[0])} My part was [your exact task], and I checked the result by [how you checked it]. I can show the work sample if that helps.`
      : `${honestStart}I haven't done this exact task yet, so I won't pretend I have. The closest thing I've done is [a related task, course or practice project], and I'd learn the rest quickly by [how you'd learn it].`;
  }
  if (/\bsalary\b|\b(hourly|monthly|expected|asking|your) (rate|pay)\b|\brates?\b|\bcompensation\b|\bbudget\b|how much (do|would|will) you (charge|expect|ask)/.test(q)) {
    return "Before I give a number, I'd like to understand the tasks and the hours. My expected rate is [your researched rate and currency], based on [the scope and your experience]. I'm open to a fair arrangement.";
  }
  if (/\bavailab|\bschedule\b|\btime ?zone|\bhours\b|when can you start|night shift/.test(q) && !/behind schedule/.test(q)) {
    return "I'm available [your real days and hours, with time zone]. I can start [your real start date]. If anything changes, I'll tell you early.";
  }
  if (/why (should|would) (we|i) (hire|choose|pick)|why (choose|hire) you|why are you (a good fit|the right)/.test(q)) {
    return `I can bring practical skills in ${skills ? skills : "[the skills this role needs]"}, plus a careful way of working. ${ex[0] ? sentence(ex[0]) : "[One example that shows it.]"} I follow instructions, check my work, and speak up early when I need clarification.`;
  }
  if (/why (do you want|did you apply|are you interested)|what made you apply|why this (role|job|position|company)/.test(q)) {
    return "I'm interested because [one real reason about this role or company]. It fits the skills I'm building, like " + (skills ? skills : "[your skills]") + ", and I want to [your real goal].";
  }
  if (/difficult|angry|upset|rude|demanding/.test(q) && /client|customer|boss|person|someone/.test(q)) {
    return "I'd stay calm and listen first, so I understand the real problem. Then I'd repeat it back, say what I can do and by when, and follow up in writing. If it's beyond what I'm allowed to decide, I'd bring it to my manager quickly.";
  }
  if (/\bmiss(ed|ing)? (a|the|your) deadline|\b(running |be |is |was |were )?late\b|behind schedule|couldn't finish|can't finish|won't finish/.test(q)) {
    return "I'd tell the client as soon as I know, not after the deadline. I'd explain what's done, what's left, and a new time I can really meet. Then I'd fix what caused the delay, so it doesn't happen again.";
  }
  if (/priorit|everything is urgent|many tasks|multiple tasks|overwhelm/.test(q)) {
    return "I'd list everything, check the deadlines, and ask which task matters most if it isn't clear. I'd do the urgent and important work first, and update the client on anything that will take longer.";
  }
  if (/\b(tools?|software|apps?|platforms?|programs?)\b/.test(q)) {
    return skills
      ? `I've used ${skills}. ${ex[0] ? sentence(ex[0]) : ""} If you use a tool I haven't tried, I learn quickly with tutorials and practice.`
      : "The tools I've used are [the tools you've actually used]. If you use something new to me, I learn it quickly with tutorials and practice.";
  }
  if (/questions? for (us|me)|anything (you want|to ask)/.test(q)) {
    return "Yes, thank you. What does a normal day look like in this role? And how do you like updates: daily messages, or a weekly summary?";
  }
  if (/mistake|challenge|problem|conflict|failure/.test(q)) {
    return "One example: [the situation]. I [the action you took]. The result was [what happened], and what I learned was [the lesson]. I keep it short and honest, without blaming anyone.";
  }
  if (/how would you|what would you do|how do you|approach|handle/.test(q)) {
    return `First I'd confirm the goal, the deadline and any rules. Then I'd break the work into steps, use only the approved information, and check everything before I hand it over. If something is missing, I'd ask instead of guessing.${ex[0] ? ` ${sentence(ex[0])}` : ""}`;
  }
  return `${ex[0] ? sentence(ex[0]) : "I don't have a matching example in my profile yet."} To answer clearly: [the situation], [what you did], and [the result or lesson]. [Use a true example.]`;
}

function localise(text: string, language: Language): string {
  if (language === "english") return text;
  const pairs: [RegExp, string][] =
    language === "taglish"
      ? [
          [/First I'd confirm/g, "Una, kukumpirmahin ko muna"],
          [/Then I'd/g, "Pagkatapos, gagawin ko"],
          [/I'm focusing on/g, "Ang focus ko ngayon ay"],
          [/, focusing on/g, ", naka-focus sa"],
          [/My main skills are/g, "Ang main skills ko ay"],
          [/I can bring practical skills in/g, "Maiaambag ko ang praktikal na skills sa"],
          [/, plus a careful way of working/g, ", at maingat na paraan ng pagtatrabaho"],
          [/\[your genuine reason\]/g, "[ang totoong dahilan mo]"],
          [/I don't have paid client experience yet, so I'll be honest about that\./g, "Wala pa akong paid client experience, kaya magiging honest ako diyan."],
        ]
      : [
          [/First I'd confirm/g, "Una, kukumpirmahin ko muna"],
          [/Then I'd/g, "Pagkatapos, gagawin ko"],
          [/I'm focusing on/g, "Ang kasalukuyan kong pinagtutuunan ay"],
          [/, focusing on/g, ", nakatuon sa"],
          [/My main skills are/g, "Ang pangunahing kasanayan ko ay"],
          [/\[your genuine reason\]/g, "[ang tunay mong dahilan]"],
          [/I don't have paid client experience yet, so I'll be honest about that\./g, "Wala pa akong karanasan sa bayad na kliyente, kaya magiging tapat ako tungkol diyan."],
        ];
  return pairs.reduce((t, [a, b]) => t.replace(a, b), text);
}

function simplify(text: string): string {
  return text
    .replace(/\bresponsibilit(y|ies)\b/g, "task")
    .replace(/\bdeliverables?\b/g, "finished work")
    .replace(/\bclarification\b/g, "help")
    .replace(/\bapproved information\b/g, "right information")
    .replace(/\barrangement\b/g, "deal")
    .replace(/\bcompensation\b/g, "pay");
}

export interface LocalDraftOptions {
  /** The earlier question when this one is a follow-up ("Tell me more"). */
  followUpOf?: string;
}

export function buildLocalPracticeDraft(profile: ExtractResult, question: string, language: Language, style: AnswerStyle = "default", opts: LocalDraftOptions = {}): CopilotSuggestion {
  const cleanQuestion = shorten(question).slice(0, 600);
  // A follow-up draws its facts from the question it refers to.
  const facts = profileFacts(profile, opts.followUpOf ? `${opts.followUpOf} ${cleanQuestion}` : cleanQuestion);
  let answer = buildEnglish(cleanQuestion, profile, facts, opts.followUpOf);
  if (style === "shorter") answer = answer.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  if (style === "simpler") answer = simplify(answer);
  answer = localise(answer.replace(/\s+/g, " ").trim(), language);
  const keyPoints = [
    "Answer the exact question first, in one or two sentences.",
    facts.practiceOnly ? "Your profile shows practice work, not paid client work: say so plainly. Practice still counts." : "Use one true example and say what you personally did.",
    "Replace every [bracket] with the truth before you say it.",
  ];
  const missingEvidence = facts.evidence.length
    ? "This is a quick local practice draft made on this device from your profile, not an AI answer. Check every detail and fill the [brackets] with the truth before speaking."
    : "No matching detail was found in your profile. Add a real example, or explain honestly how you would approach it as a beginner.";
  return {
    question: cleanQuestion,
    answer,
    keyPoints,
    verified: [],
    unsupported: [],
    evidence: facts.evidence,
    missingEvidence,
    support: facts.evidence.length ? "partial" : "none",
    alternative: "",
  };
}
