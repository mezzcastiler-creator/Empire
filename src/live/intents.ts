// The "question decoder": recognises the common kinds of VA interview questions and explains each
// one in simple Tagalog, with a three-line answer in easy English. Runs fully in the browser, with
// no AI call, so it works offline and never sends the conversation anywhere.
//
// Honesty rules for the answer lines:
//  - Facts come only from the reviewed profile (skills, projects, experience) or stay as a
//    [bracketed prompt] for the person to fill in. Nothing here invents clients or results.
//  - Lines are short (about 6–14 words) so they can be read aloud calmly.

import type { ExtractResult } from "../../shared/types";

export interface DecodeContext {
  name: string;
  service: string;
  tools: string;
  skill1: string;
  project: string;
  /** First real experience entry, if any. */
  exp?: { role: string; org: string };
  /** A tool mentioned in the question, if any. */
  tool?: string;
  /** Whether that tool is listed in the profile. */
  toolKnown?: boolean;
}

export interface Intent {
  id: string;
  type: string;
  typeTl: string;
  match: RegExp[];
  tl: (c: DecodeContext) => string;
  simple: (c: DecodeContext) => string[];
  tip?: string;
}

export interface Decoded {
  intent: Intent | null;
  type: string;
  typeTl: string;
  /** What the question is asking, in plain English (shown first). */
  meaningEn: string;
  meaningTl: string;
  simple: string[];
  /** A short tip in plain English, and the same tip in Tagalog. */
  tipEn?: string;
  tip?: string;
  words: { en: string; tl: string }[];
}

const TOOLS: Record<string, string> = {
  canva: "Canva", "google sheets": "Google Sheets", sheets: "Google Sheets", excel: "Excel", "google docs": "Google Docs", docs: "Google Docs",
  shopify: "Shopify", hubspot: "HubSpot", trello: "Trello", asana: "Asana", notion: "Notion", wordpress: "WordPress", quickbooks: "QuickBooks",
  slack: "Slack", gmail: "Gmail", "google calendar": "Google Calendar", capcut: "CapCut", "meta business suite": "Meta Business Suite",
  clickup: "ClickUp", zapier: "Zapier", mailchimp: "Mailchimp", "google drive": "Google Drive", zoom: "Zoom", photoshop: "Photoshop",
  "davinci resolve": "DaVinci Resolve", amazon: "Amazon Seller Central", etsy: "Etsy", zendesk: "Zendesk", freshdesk: "Freshdesk", airtable: "Airtable",
};

const placeholder = (value: string | undefined, fallback: string) => {
  const v = (value ?? "").trim();
  if (!v || /^not stated$/i.test(v) || /^please (add|write)/i.test(v)) return fallback;
  return v;
};
/** "a" or "an" before a word, for lines read aloud ("an E-commerce", "a social media"). */
const an = (word: string) => `${/^[aeiou]/i.test(word) && !/^(uni|use|eu)/i.test(word) ? "an" : "a"} ${word}`;
/** Shortens a name for a spoken line at a word boundary, without an ellipsis (it is read aloud). */
const cutAtWord = (value: string, n: number) => (value.length > n ? value.slice(0, n).replace(/\s+\S*$/, "") : value);
const trimTo = (value: string, n: number) => (value.length > n ? `${value.slice(0, n - 1).replace(/[\s,;:.]+\S*$/, "")}…` : value);

export function contextFrom(profile: ExtractResult, question = "", personName?: string): DecodeContext {
  const c = profile.candidate;
  const skills = c.skills.map((s) => s.trim()).filter((s) => s && !/^please/i.test(s));
  const toolSkills = skills.filter((s) => Object.values(TOOLS).some((t) => s.toLowerCase().includes(t.toLowerCase())) || Object.keys(TOOLS).some((k) => s.toLowerCase().includes(k)));
  const tools = (toolSkills.length ? toolSkills : skills).slice(0, 2).join(" and ");
  const project = c.projects.find((p) => p && !/^please/i.test(p));
  const exp = c.experience.find((e) => e.role && !/^not stated$/i.test(e.role) && e.organization && !/practice|fictional|sample|self-initiated/i.test(`${e.role} ${e.organization}`));
  const q = question.toLowerCase();
  const toolKey = Object.keys(TOOLS).sort((a, b) => b.length - a.length).find((k) => new RegExp(`\\b${k}\\b`).test(q));
  const tool = toolKey ? TOOLS[toolKey] : undefined;
  const service = placeholder(profile.job.title, placeholder(c.headline, "[your service]"))
    .replace(/\s*\(fictional\)$/i, "")
    .replace(/\b(virtual assistant|va)\b/i, "")
    .replace(/^\s*(junior|senior|entry[- ]level|beginner|part[- ]time|full[- ]time)\s+/i, "")
    .trim() || "[your service]";
  return {
    name: placeholder(personName, "[your name]"),
    service: trimTo(service, 40),
    tools: tools || "[the tools you practised]",
    skill1: trimTo(placeholder(skills[0], "[one skill you can show]"), 40),
    project: project ? cutAtWord(project.replace(/^(a |an |the )/i, "").replace(/\s*\(fictional\)/i, "").replace(/\.$/, "").replace(/\s+practice project$/i, "").trim(), 56) : "[your practice project]",
    exp: exp ? { role: exp.role, org: exp.organization } : undefined,
    tool,
    toolKnown: tool ? skills.some((s) => s.toLowerCase().includes(tool.toLowerCase())) : undefined,
  };
}

// Order matters: specific kinds come before general ones.
export const INTENTS: Intent[] = [
  {
    id: "ask-us", type: "Your questions for them", typeTl: "Tanong mo para sa kanila",
    match: [/\b(do|any) (you )?(have )?(any )?questions? (for|about) (me|us)\b/, /\banything (else )?you(?:'d| would)? (like|want) to ask\b/, /\bdo you have any questions\b/],
    tl: () => "Tinatanong kung may gusto kang itanong sa kanila. Magandang magtanong: ipinapakita nitong interesado ka.",
    simple: () => ["Yes, thank you. What does a normal day in this role look like?", "Which tools does your team use?", "How do you like to receive updates?"],
    tip: "Pumili ng isa o dalawang tanong lang.",
  },
  {
    id: "intro", type: "Introduce yourself", typeTl: "Pagpapakilala",
    match: [/\btell (me|us) (a little |a bit )?about yourself\b/, /\bintroduce yourself\b/, /\bwalk (me|us) through your (background|resume|cv)\b/, /\bwho are you\b/],
    tl: () => "Gusto niyang makilala ka: sino ka, ano ang kaya mong gawin, at bakit ka nag-a-apply.",
    simple: (c) => [`Hi, I'm ${c.name}. I'm ${an(c.service)} virtual assistant.`, c.exp ? `I worked as ${c.exp.role} at ${c.exp.org}, and I've trained in ${c.tools}.` : `I've trained in ${c.tools}, and I finished practice work like ${c.project}.`, "I'm organised, I reply quickly, and I'm ready to help your business."],
    tip: "30 hanggang 60 segundo lang. Hindi kailangan ang buong kuwento ng buhay mo.",
  },
  {
    id: "tool", type: "A specific tool", typeTl: "Tungkol sa isang app o tool",
    match: [/\b(which|what) (tools?|software|apps?|programs?|platforms?)\b/, /\b(experience|familiar|used|use|comfortable|know how to use|proficient|good) (with|in|on)?\b.*\b(canva|sheets|excel|docs|shopify|hubspot|trello|asana|notion|wordpress|quickbooks|slack|gmail|google calendar|capcut|meta business suite|clickup|zapier|mailchimp|google drive|photoshop|davinci|amazon|etsy|zendesk|freshdesk|airtable)\b/],
    tl: (c) => c.tool ? `Tinatanong kung marunong kang gumamit ng ${c.tool}, at ano na ang nagawa mo gamit ito.` : "Tinatanong kung anong mga app o tool ang alam mong gamitin sa trabaho.",
    simple: (c) => {
      if (!c.tool) return [`I use ${c.tools} in my work and practice projects.`, `For example, in ${c.project}, I [what you did with the tool].`, "I'm also happy to learn the tools your team uses."];
      if (c.toolKnown) return [`Yes, I use ${c.tool}.`, `For example, in ${c.project}, I [what you did with ${c.tool}].`, "I can show you a sample of that work."];
      return [`I've used ${c.tool} only a little so far.`, "I'm practising it now, and I learn new tools quickly.", "I'd be honest about what I can do on day one."];
    },
    tip: "Kung hindi mo pa nagamit, sabihin nang totoo. Mas mabuti iyon kaysa magkunwari.",
  },
  {
    id: "why-hire", type: "Why choose you", typeTl: "Bakit ikaw",
    match: [/\bwhy should (we|i) (hire|choose|pick) you\b/, /\bwhy (would|should) we\b/, /\bwhat makes you (different|stand out|the best|a good fit)\b/, /\bwhat can you bring\b/, /\bwhy are you (a good fit|the right)\b/],
    tl: () => "Bakit ikaw ang dapat nilang piliin? Ano ang maibibigay mo sa kanila?",
    simple: (c) => ["I'm careful, reliable, and I follow instructions well.", `I've practised ${c.tools} with sample work that I can show you.`, "If something is unclear, I ask early, so mistakes don't happen."],
  },
  {
    id: "why-job", type: "Why this job", typeTl: "Bakit ang trabahong ito",
    match: [/\bwhy (do you want|are you interested in|did you apply)\b/, /\bwhat (made|makes) you (want|apply|interested)\b/, /\bwhy (this|our) (job|role|position)\b/, /\bwhy (do you want to|did you choose to) (be|become|work as) an? (va|virtual assistant)\b/],
    tl: () => "Tinatanong kung bakit mo gusto ang trabahong ito.",
    simple: (c) => [`I enjoy ${c.service} work, and I like helping a business stay organised.`, `This role matches the skills I've been building: ${c.tools}.`, "I want to grow with a team like yours."],
    tip: "Sabihin ang totoong dahilan na tungkol sa trabaho mismo.",
  },
  {
    id: "company", type: "About their company", typeTl: "Tungkol sa kumpanya nila",
    match: [/\bwhat do you know about (us|our (company|business|brand))\b/, /\bwhy (our|this) company\b/, /\bhave you (seen|visited) our (website|page)\b/],
    tl: () => "Ano ang alam mo tungkol sa kumpanya o negosyo nila?",
    simple: (c) => ["I looked at your website, and I saw that you [what the business does].", "I like that you [something you genuinely like about them].", `I think my ${c.skill1} skills can help with [a task from the job post].`],
    tip: "Basahin ang website nila bago ang interview.",
  },
  {
    id: "experience", type: "Your experience", typeTl: "Karanasan mo",
    match: [/\b(do you have|how much|tell me about your|what is your|what's your|any) (prior |previous |relevant |work |va |virtual assistant )?experience\b/, /\bhave you (ever )?worked as an? (va|virtual assistant)\b/, /\bhow (many|long) (years?|months?)\b/, /\byears? of experience\b/, /\bhave you done this (before|kind of work)\b/],
    tl: () => "Tinatanong kung may karanasan ka na sa ganitong trabaho, at gaano katagal.",
    simple: (c) => c.exp
      ? [`Yes. I worked as ${c.exp.role} at ${c.exp.org}.`, "There, I [your main tasks].", `I've also trained in ${c.tools} for this kind of work.`]
      : ["I'm new to paid VA work, but I've trained for it.", `I finished practice work like ${c.project}, and I can show you.`, "I learn fast, and I'm ready to start with your tasks."],
    tip: "Okay lang maging beginner. Huwag mag-imbento ng client; sabihin ang practice projects mo.",
  },
  {
    id: "strength", type: "Your strengths", typeTl: "Galing o kalakasan mo",
    match: [/\bstrengths?\b/, /\bwhat are you (good|best|great) at\b/, /\bbest skill\b/],
    tl: () => "Ano ang pinakamagaling mong gawin? Ano ang kalakasan mo?",
    simple: (c) => [`One of my strengths is ${c.skill1}.`, `For example, in ${c.project}, I [what you did].`, "I also check my work carefully before I send it."],
  },
  {
    id: "weakness", type: "A weakness", typeTl: "Kahinaan mo",
    match: [/\bweakness(es)?\b/, /\barea(s)? (to|for|of) improve(ment)?\b/, /\bwhat do you struggle with\b/, /\bwhat (are you|would you like to) improv/],
    tl: () => "Ano ang kahinaan mo, at ano ang ginagawa mo para gumaling dito?",
    simple: () => ["One thing I'm improving is [a real skill, like speaking in meetings].", "I'm working on it by [what you do, like practising every day].", "It's getting better, and I welcome feedback."],
    tip: "Pumili ng totoong kahinaan na hindi seryoso, at sabihin kung paano mo inaayos.",
  },
  {
    id: "timezone", type: "Working hours and time zone", typeTl: "Oras ng trabaho at time zone",
    match: [/\btime ?zones?\b/, /\b(night|graveyard|overnight|evening) shift\b/, /\b(us|uk|australian|eastern|pacific|central) (business )?hours\b/, /\b(est|pst|cst|aest)\b/, /\bweekends?\b/, /\bwork (at night|nights|our hours)\b/],
    tl: () => "Tinatanong kung kaya mong magtrabaho sa oras nila (iba ang time zone), pati gabi o weekend.",
    simple: () => ["Yes, I can work during your business hours.", "I'm available [your hours, for example 9 p.m. to 5 a.m. Philippine time].", "I have stable internet and a quiet place to work."],
    tip: "Siguraduhin muna na kaya mo talaga ang oras bago ka sumagot ng oo.",
  },
  {
    id: "hours", type: "Hours and other work", typeTl: "Ilang oras, at iba pang trabaho",
    match: [/\bfull[- ]?time\b/, /\bpart[- ]?time\b/, /\bhow many hours\b/, /\bhours (per|a|each) (week|day)\b/, /\bother (clients|jobs|work)\b/],
    tl: () => "Ilang oras ka puwedeng magtrabaho bawat linggo, at may iba ka bang trabaho o client?",
    simple: () => ["I can work [number] hours per week.", "[I don't have other clients right now.] or [I have one other client, and the hours don't clash.]", "I'll always protect the hours I promise you."],
  },
  {
    id: "availability", type: "When you can start", typeTl: "Kailan ka makakapagsimula",
    match: [/\bavailab(le|ility)\b/, /\bwhen can you start\b/, /\b(start date|start working|how soon)\b/, /\bwhat is your schedule\b/],
    tl: () => "Kailan ka puwedeng magsimula, at anong araw at oras ka available?",
    simple: () => ["I can start [right away / on a date you choose].", "I'm available [your days and hours].", "If my schedule changes, I'll tell you early."],
  },
  {
    id: "english", type: "Your English", typeTl: "English at komunikasyon mo",
    match: [/\benglish\b/, /\bcommunication skills\b/, /\baccent\b/, /\bwritten (communication|english)\b/],
    tl: () => "Tinatanong kung kumusta ang English at paraan mo ng pakikipag-usap.",
    simple: () => ["I'm comfortable with written English, and my speaking gets better every day.", "I always double-check my messages before sending them.", "If I don't understand something, I'll politely ask you to repeat it."],
    tip: "Okay lang magdahan-dahan. Malinaw ay mas mahalaga kaysa mabilis.",
  },
  {
    id: "rate", type: "Your rate (pay)", typeTl: "Singil o sahod mo",
    match: [/\b(hourly |monthly )?rate\b/, /\bsalary\b/, /\bhow much (do|would|will) you (charge|expect|want)\b/, /\bexpected (pay|salary|compensation)\b/, /\bcompensation\b/, /\bbudget\b/],
    tl: () => "Magkano ang gusto mong sahod o singil (rate)?",
    simple: () => ["My rate is [your rate, for example a US dollar amount per hour].", "It's based on the tasks and the hours.", "I'm open to talking about what's fair for both of us."],
    tip: "Mag-research muna ng karaniwang rate para sa serbisyo mo.",
  },
  {
    id: "setup", type: "Internet and equipment", typeTl: "Internet, computer at backup",
    match: [/\binternet\b/, /\bequipment\b/, /\b(computer|laptop|pc) (setup|specs)?\b/, /\bwork setup\b/, /\bbackup\b/, /\b(power|internet) (outage|interruption|cut)\b/, /\bbrownout\b/],
    tl: () => "Tinatanong kung maayos ang internet at computer mo, at ano ang backup mo kapag nawalan ng kuryente o internet.",
    simple: () => ["I work on a [laptop] with a [fiber] internet connection.", "My backup is [mobile data, a power bank, or a nearby co-working space].", "If there's a problem, I'll message you right away."],
  },
  {
    id: "prioritise", type: "Many tasks or deadlines", typeTl: "Sabay-sabay na gawain at deadline",
    match: [/\bprioriti[sz]/, /\bmultiple (tasks|deadlines|projects|clients)\b/, /\b(many|several|a lot of) tasks\b/, /\bmeet (a |the )?deadlines?\b/, /\bdeadlines?\b/, /\boverwhelm/],
    tl: () => "Paano mo inaayos kapag sabay-sabay ang gawain o may deadline?",
    simple: () => ["First, I list all the tasks and their deadlines.", "I do the most urgent and important ones first.", "If two tasks clash, I ask you which one comes first."],
  },
  {
    id: "pressure", type: "Pressure and stress", typeTl: "Kapag pressured",
    match: [/\bpressure\b/, /\bstress(ful|ed)?\b/, /\btight deadline\b/, /\burgent\b/],
    tl: () => "Paano ka kumikilos kapag pressured o madalian ang trabaho?",
    simple: () => ["I stay calm and break the work into small steps.", "I do the most important part first.", "I tell you early if I need more time or help."],
  },
  {
    id: "mistake", type: "Mistakes", typeTl: "Kapag nagkamali",
    match: [/\bmistakes?\b/, /\berrors?\b/, /\bmessed up\b/, /\bfail(ed|ure)\b/, /\bsomething went wrong\b/],
    tl: () => "Ano ang ginagawa mo kapag nagkamali ka sa trabaho?",
    simple: () => ["I tell the client right away. I don't hide it.", "Then I fix it, and I explain what happened.", "I add a step to my checklist, so it doesn't happen again."],
  },
  {
    id: "difficult", type: "Difficult people", typeTl: "Mahirap na kausap",
    match: [/\b(difficult|angry|rude|upset|unhappy) (client|customer|person|boss)s?\b/, /\bcomplain(t|ts|ing)?\b/, /\bconflict\b/, /\bdisagree/],
    tl: () => "Paano mo hinaharap ang galit, reklamador o mahirap na client o customer?",
    simple: () => ["I stay calm and listen first.", "I say sorry for the problem and repeat what they need.", "Then I solve it or pass it to the right person, and I follow up."],
  },
  {
    id: "unclear", type: "Unclear instructions", typeTl: "Hindi malinaw ang utos",
    match: [/\b(unclear|not clear|vague|confusing) (instructions?|tasks?|brief)\b/, /\binstructions? (are|is|were) (unclear|not clear)\b/, /\bwhat (would you do|do you do) if you don'?t (know|understand)\b/, /\b(detail|information|info|data) (is|was) missing\b/, /\bmissing (from|in) the\b/],
    tl: () => "Ano ang gagawin mo kung hindi malinaw ang utos o hindi mo alam ang gagawin?",
    simple: () => ["I'd ask a clear question right away, instead of guessing.", "I'd repeat the task back to you, to be sure I understood.", "I'd also check your notes or guides first, if you have them."],
  },
  {
    id: "example", type: "A real example (story)", typeTl: "Totoong halimbawa",
    match: [/\btell me about a time\b/, /\bgive (me )?an example\b/, /\bdescribe a (time|situation)\b/, /\bshare an example\b/, /\bcan you give an example\b/],
    tl: () => "Gusto niya ng totoong halimbawa: ano ang nangyari, ano ang ginawa mo, at ano ang naging resulta.",
    simple: (c) => [`In my practice project, ${c.project}, I needed to [the task].`, "First, I [the steps you took].", "In the end, [the result, or what you learned]."],
    tip: "Tatlong bahagi: sitwasyon, ginawa mo, resulta. Totoo lang.",
  },
  {
    id: "learn", type: "Learning new things", typeTl: "Pag-aaral ng bago",
    match: [/\blearn (a |something )?new\b/, /\bhow (quickly|fast) (do|can) you learn\b/, /\bhow do you learn\b/, /\bnever used\b/, /\bnot familiar\b/],
    tl: () => "Paano ka natututo ng bagong tool o gawain, at gaano kabilis?",
    simple: () => ["I watch the official tutorial and practise on a sample first.", "I take notes, so I don't ask the same thing twice.", "I usually get comfortable with a new tool in [a few days]."],
  },
  {
    id: "privacy", type: "Private information", typeTl: "Pribadong impormasyon",
    match: [/\bconfidential/, /\bsensitive (information|data)\b/, /\bprivacy\b/, /\bpasswords?\b/, /\bdata (security|protection)\b/, /\bnda\b/],
    tl: () => "Paano mo iingatan ang pribadong impormasyon at password ng client?",
    simple: () => ["I keep client information private and use it only for the work.", "I use the logins the way you set them up, and I never share them.", "I'm happy to sign an NDA."],
  },
  {
    id: "communication", type: "Updates and replies", typeTl: "Update at pagsagot",
    match: [/\b(how|how often) (do|will|would) you (communicate|update|report|keep)\b/, /\bkeep (me|us) (informed|updated|posted)\b/, /\b(response|reply) time\b/, /\bhow (quickly|fast) (do|can|will) you (reply|respond)\b/, /\bcheck[- ]ins?\b/],
    tl: () => "Paano ka magbibigay ng update, at gaano ka kabilis sumagot sa messages?",
    simple: () => ["I send a short update at the end of each day.", "I reply within [your reply time, like one hour] during work hours.", "If I'm stuck, I ask early instead of waiting."],
  },
  {
    id: "inbox", type: "Email and calendar", typeTl: "Email at calendar",
    match: [/\b(manage|organi[sz]e|handle)\b.*\b(calendar|inbox|emails?|schedule|appointments?)\b/, /\binbox (zero|management)\b/, /\bcalendar management\b/, /\bbook (meetings|appointments)\b/],
    tl: () => "Paano mo aayusin ang email at calendar (schedule) ng client?",
    simple: () => ["I sort emails with labels, and I flag the urgent ones.", "I keep the calendar updated and send reminders before meetings.", "I check with you before I accept or move important meetings."],
  },
  {
    id: "social", type: "Social media", typeTl: "Social media",
    match: [/\bsocial media\b/, /\bcontent (calendar|plan)\b/, /\b(instagram|facebook|tiktok|linkedin) (page|account|posts?)\b/, /\bengagement\b/],
    tl: () => "Tinatanong ang paraan o karanasan mo sa pag-handle ng social media.",
    simple: () => ["I plan posts in a simple content calendar.", "I design them in Canva and schedule them ahead of time.", "I check comments and messages, and I share a short weekly report."],
  },
  {
    id: "support", type: "Customer service", typeTl: "Pagsagot sa customer",
    match: [/\bcustomer (service|support|care)\b/, /\btickets?\b/, /\bhelp ?desk\b/, /\b(chat|email) support\b/, /\b(respond|reply|answer) to an? (customer|buyer|client)\b/, /\b(customer|buyer)s? (asking|asks|who)\b/, /\b(delayed|late|lost|missing) (order|package|parcel|delivery)\b/, /\brefunds?\b/],
    tl: () => "Tinatanong kung paano ka sasagot at tutulong sa mga customer.",
    simple: () => ["I reply politely and quickly, and I use the customer's name.", "I follow your guides and templates for common questions.", "If I can't solve it, I pass it on and tell the customer what happens next."],
  },
  {
    id: "data", type: "Accuracy and data entry", typeTl: "Ingat at bilis sa data",
    match: [/\bdata entry\b/, /\baccura(te|cy)\b/, /\battention to detail\b/, /\btyping speed\b/, /\bwords per minute\b/, /\bcheck (your|my) (own )?work\b/, /\bdouble[- ]check/, /\bquality checks?\b/],
    tl: () => "Gaano ka kaingat at kabilis sa pag-encode o pag-check ng data?",
    simple: () => ["I work carefully and double-check before I submit.", "I use simple checks, like filters and spell check, to find mistakes.", "My typing speed is [your words per minute]."],
  },
  {
    id: "store", type: "Online store work", typeTl: "Online store",
    match: [/\bproduct (listings?|descriptions?|uploads?)\b/, /\binventory\b/, /\be-?commerce\b/, /\b(online )?store\b/, /\b(customer |online )?orders\b/, /\border status\b/],
    tl: () => "Tinatanong ang karanasan mo sa online store: products, listing at orders.",
    simple: () => ["I can add and update products with the right titles, prices and photos.", "I check details against your product sheet before I publish.", "If something is missing, I ask instead of guessing."],
  },
  {
    id: "leads", type: "Research and leads", typeTl: "Research at leads",
    match: [/\blead (gen|generation|list)s?\b/, /\bleads\b/, /\bprospect(s|ing)?\b/, /\bcrm\b/, /\bresearch\b/],
    tl: () => "Tinatanong kung paano ka maghahanap ng leads (posibleng customer) o magre-research.",
    simple: () => ["I find leads that match your ideal customer and list them in a sheet or CRM.", "I check that each contact detail is correct and current.", "I can send a small sample first, so you can check it."],
  },
  {
    id: "remote", type: "Working alone from home", typeTl: "Mag-isang trabaho sa bahay",
    match: [/\bindependent(ly)?\b/, /\bwithout (supervision|someone watching)\b/, /\bwork(ing)? from home\b/, /\bremote(ly)?\b/, /\bself[- ]motivated\b/, /\bstay (focused|productive)\b/],
    tl: () => "Kaya mo bang magtrabaho nang mag-isa sa bahay, kahit walang nagbabantay?",
    simple: () => ["Yes. I plan my day with a simple to-do list.", "I have a quiet work area and fixed work hours.", "I send updates, so you always know where things are."],
  },
  {
    id: "organised", type: "Staying organised", typeTl: "Pagiging organisado",
    match: [/\borgani[sz]ed\b/, /\bkeep track\b/, /\bto-?do list\b/, /\bproductivity\b/, /\bhow do you organi[sz]e\b/],
    tl: () => "Paano mo pinapanatiling maayos at organisado ang trabaho mo?",
    simple: () => ["I use a to-do list and a calendar for every deadline.", "I keep files in folders with clear names.", "At the end of the day, I check what's done and plan tomorrow."],
  },
  {
    id: "goals", type: "Your future plans", typeTl: "Plano mo sa hinaharap",
    match: [/\b(five|5) years\b/, /\bfuture (plans|goals)\b/, /\b(career|long[- ]term) (goals?|plans?)\b/, /\bwhat are your goals\b/],
    tl: () => "Ano ang plano mo sa hinaharap? Saan mo nakikita ang sarili mo makalipas ang ilang taon?",
    simple: (c) => [`I want to grow as ${an(c.service)} virtual assistant.`, "I'd like to work long-term with a client I can help grow.", "I'm learning new skills every week to get there."],
  },
  {
    id: "trial", type: "Test task", typeTl: "Test o trial na gawain",
    match: [/\b(test|trial|sample) (task|project|assignment)\b/, /\bpaid trial\b/, /\bassessment\b/],
    tl: () => "Handa ka bang gumawa ng maikling test o trial na gawain?",
    simple: () => ["Yes, I'm happy to do a short test task.", "Could you tell me the deadline and how you'll check it?", "I'll send it on time, with a short note on how I did it."],
    tip: "Ingat: ang malaking 'test' na walang bayad ay maaaring scam. Dapat maikli lang.",
  },
  {
    id: "leave", type: "Your last job", typeTl: "Dating trabaho",
    match: [/\bwhy (did|are) you leav/, /\bprevious (job|employer|company)\b/, /\blast job\b/],
    tl: () => "Bakit ka umalis (o aalis) sa dati mong trabaho?",
    simple: () => ["I'm looking for work that matches the skills I've been building.", "I want to grow as a virtual assistant and work from home.", "I left on good terms, and I'm grateful for what I learned."],
    tip: "Huwag siraan ang dating employer. Positibo lang.",
  },
  {
    id: "calls", type: "Calls and camera", typeTl: "Video call at telepono",
    match: [/\bcamera\b/, /\bvideo (on|calls?)\b/, /\bphone calls?\b/, /\bcold call/],
    tl: () => "Okay ka lang ba sa video call, naka-camera, o pagtawag sa telepono?",
    simple: () => ["Yes, I'm comfortable with video calls.", "I have a quiet space and a working camera and microphone.", "For phone calls, I prepare a short script first."],
  },
  {
    id: "process", type: "How you would do a task", typeTl: "Paano mo gagawin ang isang gawain",
    match: [/\bhow would you\b/, /\bwhat would you do\b/, /\bwhat('s| is) your (approach|process)\b/, /\bhow do you (handle|approach|make sure)\b/, /\bwalk (me|us) through how\b/],
    tl: () => "Tinatanong kung paano mo gagawin ang isang gawain, hakbang-hakbang.",
    simple: () => ["First, I'd confirm what you need and the deadline.", "Then I'd do it step by step, using your approved information.", "Before I send it, I'd check it once more, and ask if anything is unclear."],
  },
];

// Common interview words with a short Tagalog meaning. Matched by word start, so "prioritise",
// "prioritize" and "priorities" all find "priorit".
const GLOSSARY: [string, string, string][] = [
  ["experienc", "experience", "karanasan"], ["availab", "available", "bakante o handa sa oras"], ["schedul", "schedule", "iskedyul o oras"],
  ["deadline", "deadline", "huling araw o oras ng pagtapos"], ["strength", "strength", "kalakasan, galing"], ["weakness", "weakness", "kahinaan"],
  ["rate", "rate", "singil o bayad"], ["salary", "salary", "sahod"], ["expect", "expect", "inaasahan"], ["priorit", "prioritise", "unahin ang mas mahalaga"],
  ["handl", "handle", "asikasuhin o harapin"], ["manag", "manage", "pamahalaan, ayusin"], ["organi", "organise", "ayusin nang maayos"],
  ["task", "task", "gawain"], ["client", "client", "kliyente (ang nagbabayad sa iyo)"], ["customer", "customer", "mamimili o customer ng negosyo"],
  ["confidential", "confidential", "lihim, pribado"], ["improv", "improve", "pagbutihin"], ["challeng", "challenge", "hamon, pagsubok"],
  ["responsib", "responsibility", "tungkulin"], ["familiar", "familiar", "alam mo na, nagamit mo na"], ["comfortabl", "comfortable", "sanay, komportable"],
  ["tool", "tool", "app o programa"], ["software", "software", "app o programa sa computer"], ["skill", "skill", "kakayahan"],
  ["background", "background", "pinagmulan at karanasan"], ["previous", "previous", "dati"], ["hire", "hire", "kunin sa trabaho"],
  ["team", "team", "grupo ng magkakatrabaho"], ["updat", "update", "balita o ulat"], ["report", "report", "ulat"], ["feedback", "feedback", "puna o komento"],
  ["goal", "goal", "layunin"], ["example", "example", "halimbawa"], ["situation", "situation", "sitwasyon"], ["solv", "solve", "lutasin"],
  ["issue", "issue", "problema"], ["mistake", "mistake", "pagkakamali"], ["pressur", "pressure", "presyon, pagmamadali"], ["independ", "independently", "mag-isa, sariling diskarte"],
  ["reliab", "reliable", "maaasahan"], ["accura", "accurate", "tama, eksakto"], ["detail", "detail", "detalye"], ["research", "research", "paghahanap ng impormasyon"],
  ["inbox", "inbox", "lalagyan ng mga email"], ["calendar", "calendar", "kalendaryo o schedule"], ["appointment", "appointment", "nakatakdang pagkikita"],
  ["meeting", "meeting", "pulong"], ["shift", "shift", "oras ng trabaho"], ["weekend", "weekend", "Sabado at Linggo"], ["trial", "trial", "subok o pagsubok"],
  ["assessment", "assessment", "pagsusulit"], ["requirement", "requirement", "kailangan"], ["qualif", "qualification", "katangiang hinahanap"],
  ["role", "role", "posisyon o tungkulin"], ["position", "position", "posisyon"], ["describ", "describe", "ilarawan"], ["explain", "explain", "ipaliwanag"],
  ["approach", "approach", "paraan"], ["process", "process", "mga hakbang"], ["communicat", "communicate", "makipag-usap"], ["respond", "respond", "sumagot"],
  ["urgent", "urgent", "madalian"], ["equipment", "equipment", "kagamitan"], ["backup", "backup", "reserba"], ["outage", "outage", "pagkawala ng kuryente o internet"],
  ["interest", "interested", "interesado"], ["motivat", "motivated", "may sigla"], ["long-term", "long-term", "pangmatagalan"], ["listing", "listing", "listahan ng produkto"],
  ["inventor", "inventory", "bilang ng stock"], ["lead", "lead", "posibleng customer"], ["engagement", "engagement", "pakikisalamuha ng followers"], ["content", "content", "nilalaman o post"],
  ["compensat", "compensation", "bayad o sahod"], ["onboard", "onboarding", "unang araw at pagsasanay"], ["portfolio", "portfolio", "koleksyon ng sample na trabaho"],
  ["deliverabl", "deliverable", "trabahong ibibigay mo"], ["scope", "scope", "sakop ng trabaho"], ["prefer", "prefer", "mas gusto"], ["strong", "strong", "malakas, magaling"],
  ["handle", "handle", "asikasuhin"], ["achiev", "achieve", "makamit"], ["proud", "proud", "ipinagmamalaki"], ["difficult", "difficult", "mahirap"],
  ["conflict", "conflict", "away o hindi pagkakasundo"], ["recommend", "recommend", "magmungkahi"], ["fit", "fit", "bagay, akma"], ["passion", "passion", "hilig"],
];

/** Up to five interview words found in the question, with their Tagalog meaning. */
export function keyWords(question: string, limit = 5): { en: string; tl: string }[] {
  const tokens = question.toLowerCase().replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter(Boolean);
  const out: { en: string; tl: string }[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    const hit = GLOSSARY.find(([stem]) => token.startsWith(stem) && (stem.length >= 4 || token === stem));
    if (hit && !seen.has(hit[1])) {
      seen.add(hit[1]);
      out.push({ en: hit[1], tl: hit[2] });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function findIntent(question: string): Intent | null {
  const q = ` ${question.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ")} `;
  return INTENTS.find((intent) => intent.match.some((re) => re.test(q))) ?? null;
}

// What each kind of question is asking, in plain English. Shown first; the Tagalog meaning is
// shown only when the person turns Tagalog help on.
const MEANING_EN: Record<string, (c: DecodeContext) => string> = {
  "ask-us": () => "They are asking if you have questions for them. Asking one good question shows you are interested.",
  intro: () => "They want to get to know you: who you are, what you can do, and why you are applying.",
  tool: (c) => (c.tool ? `They want to know if you can use ${c.tool}, and what you have done with it.` : "They want to know which apps and tools you can use for work."),
  "why-hire": () => "They are asking why they should choose you, and what you can bring to their team.",
  "why-job": () => "They want to know why you want this job.",
  company: () => "They want to know what you know about their company or business.",
  experience: () => "They are asking if you have done this kind of work before, and for how long.",
  strength: () => "They want to know what you are best at.",
  weakness: () => "They are asking about a weakness, and what you are doing to improve it.",
  timezone: () => "They are asking if you can work during their hours, even in a different time zone.",
  hours: () => "They want to know how many hours a week you can work, and if you have other jobs or clients.",
  availability: () => "They want to know when you can start, and which days and times you are free.",
  english: () => "They are asking about your English and how you communicate.",
  rate: () => "They are asking how much you want to be paid.",
  setup: () => "They want to know if your internet and computer are reliable, and what your backup plan is.",
  prioritise: () => "They want to know how you handle many tasks or deadlines at the same time.",
  pressure: () => "They want to know how you work when things are busy or urgent.",
  mistake: () => "They want to know what you do when you make a mistake at work.",
  difficult: () => "They are asking how you deal with an upset or difficult client or customer.",
  unclear: () => "They want to know what you do when instructions are not clear, or you don't know what to do.",
  example: () => "They want a real example: what happened, what you did, and what the result was.",
  learn: () => "They want to know how you learn a new tool or task, and how quickly.",
  privacy: () => "They want to know how you keep a client's private information and passwords safe.",
  communication: () => "They want to know how you give updates, and how fast you reply to messages.",
  inbox: () => "They are asking how you would organise a client's email and calendar.",
  social: () => "They are asking how you handle social media, or what you have done with it.",
  support: () => "They want to know how you would answer and help customers.",
  data: () => "They want to know how careful and quick you are with data entry and checking.",
  store: () => "They are asking about online store work: products, listings and orders.",
  leads: () => "They want to know how you would research and find leads (possible customers).",
  remote: () => "They are asking if you can work on your own from home, without someone watching.",
  organised: () => "They want to know how you keep your work neat and organised.",
  goals: () => "They are asking about your future plans: where you see yourself in a few years.",
  trial: () => "They are asking if you are willing to do a short test task.",
  leave: () => "They want to know why you left, or are leaving, your last job.",
  calls: () => "They are asking if you are comfortable with video calls, your camera, and phone calls.",
  process: () => "They want you to explain, step by step, how you would do a task.",
};

const TIP_EN: Record<string, string> = {
  "ask-us": "Pick only one or two questions.",
  intro: "Keep it to 30 to 60 seconds. They don't need your whole life story.",
  tool: "If you haven't used it, say so honestly. That is better than pretending.",
  "why-job": "Give a real reason that is about the work itself.",
  company: "Read their website before the interview.",
  experience: "It's okay to be a beginner. Never invent a client; talk about your practice projects.",
  weakness: "Pick a real weakness that isn't serious, and say how you are fixing it.",
  timezone: "Make sure you can really work those hours before you say yes.",
  english: "It's okay to go slowly. Being clear matters more than being fast.",
  rate: "Research the usual rate for your service first.",
  example: "Three parts: the situation, what you did, the result. Keep it true.",
  trial: "Careful: a big unpaid 'test' can be a scam. A real test task is short.",
  leave: "Don't speak badly about your last employer. Stay positive.",
  process: "If you didn't understand, it's okay to ask them to repeat. That is better than a wrong answer.",
};
const GENERAL_TIP_EN = "If you didn't understand, it's okay to ask them to repeat. That is better than a wrong answer.";

export function decodeQuestion(question: string, profile: ExtractResult, personName?: string): Decoded {
  const ctx = contextFrom(profile, question, personName);
  const intent = findIntent(question);
  const words = keyWords(question);
  if (intent) {
    return { intent, type: intent.type, typeTl: intent.typeTl, meaningEn: (MEANING_EN[intent.id] ?? (() => "They are asking you a question about your work."))(ctx), meaningTl: intent.tl(ctx), simple: intent.simple(ctx), tipEn: TIP_EN[intent.id], tip: intent.tip, words };
  }
  return {
    intent: null,
    type: "General question",
    typeTl: "Pangkalahatang tanong",
    meaningEn: words.length
      ? `This is a general question. Look at the key words below. If it isn't clear, you can say: "Sorry, could you say that again, please?"`
      : `The question wasn't clear. You can say: "Sorry, could you say that again, please?"`,
    meaningTl: words.length
      ? `Hindi ko matukoy nang sigurado ang uri ng tanong. Tingnan ang mahahalagang salita sa ibaba. Kung hindi malinaw, puwede mong sabihin: "Sorry, could you say that again, please?"`
      : `Hindi ko matukoy ang tanong. Puwede mong sabihin: "Sorry, could you say that again, please?"`,
    simple: ["Thank you for the question.", "In my practice work, I [what you did that fits this question].", "I always check my work, and I ask when something is unclear."],
    tipEn: GENERAL_TIP_EN,
    tip: "Kung hindi mo naintindihan, okay lang magpaulit. Mas mabuti iyon kaysa sumagot nang mali.",
    words,
  };
}

/** True when a line still has a [bracketed prompt] the person must fill in before saying it. */
export const needsFilling = (line: string) => /\[[^\]]+\]/.test(line);
