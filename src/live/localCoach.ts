import type { AnswerStyle, CopilotSuggestion, ExtractResult, Language } from "../../shared/types";
import { profileSources } from "../../shared/copilot";

const words = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((word) => word.length > 2);
const STOP = new Set("tell me about yourself can you could would should what when where why how have has had the a an and or for from with that this your you our are was were do did does is it to of in on as i my we they them their please explain describe experience handle manage work role job client question".split(" "));
const shorten = (text: string) => text.replace(/\s+/g, " ").trim();

function chooseEvidence(profile: ExtractResult, question: string): string[] {
  const sources = profileSources(profile);
  const qWords = new Set(words(question).filter((word) => !STOP.has(word)));
  const ranked = sources.map((source, index) => {
    const sourceWords = words(source.text);
    const overlap = sourceWords.filter((word) => qWords.has(word)).length;
    const isSkill = source.text.toLowerCase().startsWith("skills:");
    return { source, score: overlap * 3 + (isSkill ? 0.3 : 0) - index * 0.001 };
  }).sort((a, b) => b.score - a.score);
  const experienceQuestion = /experience|worked|handled|project|responsibilit/i.test(question);
  const filtered = experienceQuestion ? ranked.filter((item) => !/^(headline|summary|skills|education|certification)/i.test(item.source.text)) : ranked;
  const useful = filtered.filter((item) => item.score > 0.3).slice(0, 3).map((item) => item.source.text);
  if (useful.length) return useful;
  const fallback = [profile.candidate.summary, ...profile.candidate.experience.flatMap((item) => item.highlights), ...profile.candidate.projects, ...profile.candidate.skills.map((skill) => `Skill: ${skill}`)].filter((item) => item && !/^please (write|add)/i.test(item));
  return [...new Set(fallback)].slice(0, 3);
}

function buildEnglish(question: string, profile: ExtractResult, evidence: string[]) {
  const q = question.toLowerCase();
  const c = profile.candidate;
  const fact = evidence[0];
  const skills = c.skills.slice(0, 3).join(", ");
  if (/tell me about yourself|introduce yourself|walk me through your background/.test(q)) {
    const headline = c.headline && !/^please add/i.test(c.headline) ? c.headline : "the service described in this role";
    const summary = c.summary && !/^please write/i.test(c.summary) ? c.summary : "I am building my skills through relevant learning and practice.";
    return `I am focusing on ${headline}. ${summary} ${fact ? `One example from my profile is: ${fact}.` : "I am preparing a relevant practice sample so I can demonstrate my process."} I would be glad to explain what I did and how I checked the work. [Add your genuine reason for applying.]`;
  }
  if (/strength|good at|best skill/.test(q)) {
    return `One strength I can discuss is ${skills || "[name one skill you can demonstrate]"}. ${fact ? `My profile includes this example: ${fact}.` : "I am preparing a practice example to demonstrate this skill."} I try to use a clear process, check my work, and communicate early if something is unclear. [Add a specific example and what the result was.]`;
  }
  if (/weakness|improve|development area/.test(q)) {
    return "One area I am improving is [name a genuine skill or work habit]. I am working on it by [specific practice or learning action]. I check my progress by [how you measure improvement]. I am comfortable asking for feedback and applying it.";
  }
  if (/how long|years? of experience|how many years|how much experience/.test(q)) {
    return "I have [your accurate length of experience] working on [the specific task or service]. My relevant example is [one true work, volunteer, school, or practice example]. I want to be accurate about my experience, so I can also explain which parts I have done independently and which parts I am still learning.";
  }
  if (/salary|rate|pay|budget/.test(q)) {
    return "I would like to understand the responsibilities, expected hours, and scope first. My expected rate is [your researched rate and currency], based on [hours, task complexity, and experience]. I am open to discussing a fair arrangement that matches the agreed deliverables.";
  }
  if (/availability|schedule|time zone|hours|when can you start/.test(q)) {
    return "My current availability is [your actual days and hours, including time zone]. I can confirm the schedule once I understand the expected coverage and deadlines. If my availability changes, I will communicate it as early as possible.";
  }
  if (/why (should|would) (we|i) hire|why choose you/.test(q)) {
    return `I can bring ${skills || "a willingness to learn the required workflow"} and a careful approach to the work. ${fact ? `A relevant detail from my profile is: ${fact}.` : "I am building a portfolio sample so you can review my process."} I will follow your instructions, check my work, and communicate when I need clarification. [Add why this role matches your genuine interests.]`;
  }
  if (/experience|handled|worked with|used/.test(q)) {
    return fact
      ? `A relevant detail from my background is: ${fact}. My role was to [explain your exact responsibility]. I approached it by [steps you actually took] and checked the result by [quality check]. I can show the related work sample if helpful.`
      : "I have not added a directly matching example to my profile yet. I would be honest about that and explain a related task I have completed, including the steps I took and how I checked the result. [Add a real work, school, volunteer, or practice example.]";
  }
  if (/how would you|what would you do|approach|handle/.test(q)) {
    return `I would first confirm the expected result, deadline, and any rules I need to follow. Then I would break the task into steps, use the approved source information, and check the output before handing it over. If something is missing or outside my authority, I would ask instead of guessing. ${fact ? `A related detail in my profile is: ${fact}.` : "I would practise the workflow with sample information before handling live work."}`;
  }
  if (/difficult|challenge|problem|mistake|conflict/.test(q)) {
    return "I would explain the situation honestly, what needed to be done, the action I personally took, and the result or lesson. I would keep the example specific and avoid blaming others. [Choose a real example and describe the steps you took.]";
  }
  return `${fact ? `A relevant detail from my profile is: ${fact}.` : "I do not have a matching example recorded in my profile yet."} To answer this question clearly, I would first explain the situation, then the action I personally took, and finally the result or lesson. [Add a specific example that is true for you.]`;
}

function localise(text: string, language: Language): string {
  if (language === "english") return text;
  if (language === "taglish") {
    return text
      .replace("I would first", "Una, i-clarify ko muna")
      .replace("Then I would", "Pagkatapos, gagawin ko")
      .replace("I would not guess", "Hindi ako manghuhula")
      .replace("My profile includes this example:", "May example sa profile ko:")
      .replace("A relevant detail from my profile is:", "May relevant detail sa profile ko:")
      .replace("I am focusing on", "Ang focus ko ngayon ay")
      .replace("I can bring", "Maiaambag ko ang")
      .replace("I would be glad to explain", "Handa akong ipaliwanag")
      .replace("[Add your genuine reason for applying.]", "[Idagdag ang totoong dahilan mo sa pag-apply.]")
      .replace("[Add a specific example and what the result was.]", "[Magbigay ng totoong example at resulta.]");
  }
  return text
    .replace("I would first confirm", "Una, kukumpirmahin ko muna")
    .replace("Then I would", "Pagkatapos, gagawin ko")
    .replace("I would not guess", "Hindi ako manghuhula")
    .replace("A relevant detail from my profile is:", "May kaugnay na detalye sa profile ko:")
    .replace("I am focusing on", "Ang kasalukuyan kong pinag-aaralan ay")
    .replace("I would be glad to explain", "Maaari kong ipaliwanag")
    .replace("[Add your genuine reason for applying.]", "[Idagdag ang tunay mong dahilan sa pag-aapply.]");
}

export function buildLocalPracticeDraft(profile: ExtractResult, question: string, language: Language, style: AnswerStyle = "default"): CopilotSuggestion {
  const cleanQuestion = shorten(question).slice(0, 600);
  const evidence = chooseEvidence(profile, cleanQuestion);
  let answer = localise(buildEnglish(cleanQuestion, profile, evidence), language);
  if (style === "shorter") answer = answer.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  if (style === "simpler") answer = answer.replace(/responsibility/g, "task").replace(/authorised/g, "approved").replace(/deliverable/g, "finished work").replace(/relevant/g, "related");
  const keyPoints = ["Answer the exact question first.", "Use one true example from your work, study, volunteering, or labelled practice.", "Explain what you personally did and how you checked it."];
  const missingEvidence = evidence.length
    ? "This is a local practice draft, not a verified AI answer. Confirm that every detail is accurate and replace all bracketed prompts before speaking."
    : "No matching evidence was found in the profile. Add a real example or explain honestly how you would approach the task as a beginner.";
  return {
    question: cleanQuestion,
    answer,
    keyPoints,
    verified: [],
    unsupported: [],
    evidence,
    missingEvidence,
    support: evidence.length ? "partial" : "none",
    alternative: "",
  };
}
