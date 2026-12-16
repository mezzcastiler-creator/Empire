// VA Task Help: explains a client task the user pastes in or uploads, in plain English and Tagalog,
// with steps, a sample workflow, common mistakes, questions to ask the client and a check of a draft.
// Everything runs on this device with simple rules (no AI, nothing is sent anywhere). The rules
// recognise common kinds of VA work; they cannot read screenshots or understand every task, and the
// screen says so.

import { DICTIONARY } from "./data";

export interface TaskCategory {
  id: string;
  label: string;
  match: RegExp;
  meaningEn: string;
  meaningTl: string;
  steps: string[];
  workflow: string[];
  mistakes: string[];
  questions: string[];
  track: string;
}

export const TASK_CATEGORIES: TaskCategory[] = [
  {
    id: "sheets",
    label: "Spreadsheet work",
    match: /\b(spreadsheets?|google sheets?|sheets?|excel|csv|columns?|rows?|vlookup|xlookup|pivot|formulas?|cells?)\b/gi,
    meaningEn: "The client wants you to work in a spreadsheet: tidy it, sort it, calculate something or report on the rows of data.",
    meaningTl: "Gusto ng client na ayusin o gamitin mo ang isang spreadsheet (Google Sheets o Excel): linisin, ayusin ang pagkakasunod, kuwentahin, o gawan ng maikling report ang mga row ng data.",
    steps: [
      "Make a copy of the file first (File → Make a copy) so the original stays safe.",
      "Read the column headers and write down what each one means.",
      "Fix one thing at a time: duplicates, then spelling and capitals, then formats such as dates and phone numbers.",
      "Use formulas instead of typing results by hand, e.g. =TRIM(A2), =PROPER(A2), or =COUNTIF(A:A,A2)>1 to spot duplicates.",
      "Add a Notes column for anything you couldn't fix. Don't guess missing data.",
      "Send the link with a three-line summary: what you changed, what's left, and what needs their answer.",
    ],
    workflow: ["Copy the file", "Clean", "Check formats", "Flag gaps", "Summarise"],
    mistakes: [
      "Editing the client's only copy of the file.",
      "Inventing missing emails or phone numbers.",
      "Sorting one column on its own, which mixes up the rows. Select the whole table first.",
    ],
    questions: [
      "Which columns matter most, and is there a format you prefer (for example dates as DD/MM/YYYY)?",
      "Should I delete duplicates, or only highlight them for you?",
    ],
    track: "google-workspace",
  },
  {
    id: "email",
    label: "Email and inbox",
    match: /\b(inbox|e-?mails?|gmail|outlook|repl(y|ies)|newsletters?|follow[- ]?ups?|labels?|filters?)\b/gi,
    meaningEn: "The client wants help with email: sorting the inbox, drafting replies or sending follow-ups.",
    meaningTl: "Tungkol sa email ang gawain: ayusin ang inbox, gumawa ng draft na sagot, o mag-follow up sa mga tao.",
    steps: [
      "Confirm whether you may send emails yourself or should only leave drafts.",
      "Sort first: urgent, needs the client, you can answer, can be archived.",
      "Use the labels or folders the client already has. Don't start a new system without asking.",
      "Draft replies from a template, then add the person's name and the real details.",
      "Never delete emails unless the client says so. Archive them instead.",
      "End the day with a short note: what you answered and what is waiting for them.",
    ],
    workflow: ["Sort", "Label", "Draft", "Check", "Report"],
    mistakes: [
      "Sending a reply the client wanted to see first.",
      "Deleting emails instead of archiving them.",
      "Replying in the wrong thread or forgetting the attachment.",
    ],
    questions: [
      "May I send replies myself, or should I leave them as drafts for you to check?",
      "Which emails should always go to you first?",
    ],
    track: "executive-assistant",
  },
  {
    id: "canva",
    label: "Graphics and design",
    match: /\b(canva|graphics?|designs?|posters?|banners?|thumbnails?|logos?|brand kit|flyers?|templates?|mock-?ups?)\b/gi,
    meaningEn: "The client wants a visual made, usually in Canva, that matches their brand.",
    meaningTl: "Gagawa ka ng graphic o disenyo (kadalasan sa Canva) na bagay sa brand ng client: tamang kulay, font at laki.",
    steps: [
      "Ask for the brand kit: logo, colours and fonts. If there isn't one, ask for two examples they like.",
      "Confirm the size and where it will be posted (for example an Instagram post is 1080 × 1350).",
      "Start from a template, then change the colours, fonts and photos to match the brand.",
      "Keep one main message and make the text big enough to read on a phone.",
      "Check the spelling, then export the right file type: PNG for posts, PDF for print.",
      "Share the file or an edit link with a clear name, such as 2026-12-16_promo_IG.png.",
    ],
    workflow: ["Brief", "Size", "Template", "Brand", "Proofread", "Export"],
    mistakes: [
      "Using photos or fonts you don't have the right to use.",
      "Putting too much text on one graphic.",
      "Exporting the wrong size for the platform.",
    ],
    questions: [
      "Where will this be posted, and what size do you need?",
      "Do you have a brand kit, or examples of designs you like?",
    ],
    track: "canva-design-va",
  },
  {
    id: "social",
    label: "Social media",
    match: /\b(instagram|facebook|tiktok|linkedin|social media|posts?|reels?|captions?|hashtags?|content calendar|engagement|comments?|followers?)\b/gi,
    meaningEn: "The client wants help with their social media: planning, writing captions, posting or answering comments.",
    meaningTl: "Tungkol sa social media ng client: magplano ng posts, sumulat ng caption, mag-post o sumagot sa mga comment.",
    steps: [
      "Find out the goal this month: more followers, more messages or more sales.",
      "Look at their last 10 posts to learn their tone and what worked.",
      "Plan in a simple calendar: date, platform, post type, caption, visual and call to action.",
      "Write captions with a hook in the first line and one clear call to action.",
      "Schedule posts in the client's tool (for example Meta Business Suite) only after they approve.",
      "Report weekly: posts made, comments answered and questions people asked.",
    ],
    workflow: ["Goal", "Plan", "Write", "Approve", "Schedule", "Report"],
    mistakes: [
      "Posting before the client approves.",
      "Copying another brand's captions or photos.",
      "Promising a number of followers or sales.",
    ],
    questions: [
      "Do you want to approve posts before they go live?",
      "What's the main goal for this month?",
    ],
    track: "social-media",
  },
  {
    id: "support",
    label: "Customer support",
    match: /\b(customers?|tickets?|complaints?|refunds?|helpdesk|zendesk|freshdesk|gorgias|live chat|chat support|returns?|orders?)\b/gi,
    meaningEn: "The client wants you to answer their customers: questions, complaints, orders or refunds.",
    meaningTl: "Sasagutin mo ang mga customer ng client: mga tanong, reklamo, order o refund, ayon sa patakaran ng negosyo.",
    steps: [
      "Read the client's policies on refunds, shipping and returns before you answer anyone.",
      "Use saved replies as a base, then add the customer's name and order details.",
      "Answer in this order: thank or apologise, give the answer, say the next step, close politely.",
      "Pass anything outside the policy to the client: big refunds, threats or legal words.",
      "Tag or log each ticket so nothing is answered twice.",
      "Send a daily summary: tickets solved, tickets waiting and common questions.",
    ],
    workflow: ["Read policy", "Reply", "Escalate", "Log", "Summarise"],
    mistakes: [
      "Promising a refund or discount the client didn't approve.",
      "Pasting a saved reply without the customer's details.",
      "Arguing with an angry customer.",
    ],
    questions: [
      "What may I approve myself (refund amount, discount), and what should I pass to you?",
      "Where can I find your refund and shipping policies?",
    ],
    track: "customer-support",
  },
  {
    id: "calendar",
    label: "Calendar and scheduling",
    match: /\b(calendars?|schedul\w*|meetings?|appointments?|calendly|zoom|google meet|time ?zones?|availability|reschedul\w*|invites?)\b/gi,
    meaningEn: "The client wants their time managed: booking meetings, moving them or keeping their calendar clear.",
    meaningTl: "Ikaw ang mag-aayos ng oras ng client: mag-book ng meeting, maglipat ng schedule, at bantayan na walang sabay-sabay.",
    steps: [
      "Confirm the client's time zone and working hours.",
      "Write every time with its time zone, for example 3:00 PM PHT / 2:00 AM EST.",
      "Check for clashes and leave a short break between meetings.",
      "Send the invite with the call link, the agenda and who should attend.",
      "Set reminders and keep a list of the changes you made.",
      "Tell the client about anything that needs their decision.",
    ],
    workflow: ["Time zone", "Check clashes", "Invite", "Remind", "Confirm"],
    mistakes: [
      "Forgetting the time zone or daylight saving time.",
      "Booking two meetings at the same time.",
      "Accepting a meeting the client didn't agree to.",
    ],
    questions: [
      "Which hours should I keep free for you?",
      "May I accept invites for you, or should I only suggest times?",
    ],
    track: "executive-assistant",
  },
  {
    id: "data",
    label: "Research and data entry",
    match: /\b(research|data entry|leads?|list of|prospects?|directory|crm|hubspot|google maps|contacts?|look up|find \d+)\b/gi,
    meaningEn: "The client wants you to find or enter information, such as leads, contacts, prices or facts, in a list or a CRM.",
    meaningTl: "Maghahanap o maglalagay ka ng impormasyon (leads, contacts, presyo o detalye) sa isang listahan o CRM.",
    steps: [
      "Agree on the columns before you start, for example name, website, email, source and notes.",
      "Use public business information only. Never buy or copy private lists.",
      "Write down where each item came from (the source) and the date you checked it.",
      "Check five rows yourself before you do the rest.",
      "Mark anything uncertain instead of guessing.",
      "Deliver the sheet with a short note on how you searched.",
    ],
    workflow: ["Columns", "Search", "Record source", "Spot-check", "Deliver"],
    mistakes: [
      "Guessing emails or phone numbers.",
      "Collecting personal details that people didn't make public.",
      "Leaving out the source, so the client can't check the data.",
    ],
    questions: [
      "Which columns do you need, and how many rows?",
      "Is there a kind of business or an area I should skip?",
    ],
    track: "data-research-va",
  },
  {
    id: "docs",
    label: "Documents and SOPs",
    match: /\b(google docs?|documents?|docs?|sops?|proposals?|reports?|minutes|summar\w*|proofread\w*|formatting|pdfs?|word file)\b/gi,
    meaningEn: "The client wants a document written, tidied, summarised or turned into steps (an SOP).",
    meaningTl: "Gagawa, aayusin o ibubuod mo ang isang dokumento, o gagawin mong malinaw na hakbang (SOP) ang isang proseso.",
    steps: [
      "Ask who will read it and what they should do after reading.",
      "Outline first: headings, then bullet points under each heading.",
      "Write plainly: short sentences and one idea per paragraph.",
      "Use the same heading styles and spacing all the way through.",
      "Proofread, and check names, dates and numbers against the source.",
      "Share it with comment access and list what you changed.",
    ],
    workflow: ["Reader", "Outline", "Write", "Format", "Proofread", "Share"],
    mistakes: [
      "Changing the meaning when you summarise.",
      "Mixing fonts and spacing.",
      "Giving edit access to the wrong people.",
    ],
    questions: [
      "Who will read this, and how long should it be?",
      "Do you have a template or an example I should follow?",
    ],
    track: "va-foundations",
  },
];

export const GENERAL_CATEGORY: TaskCategory = {
  id: "general",
  label: "General VA task",
  match: /$^/g,
  meaningEn: "This looks like a general task. Break it into small steps and confirm what 'done' looks like before you start.",
  meaningTl: "Mukhang pangkalahatang gawain ito. Hatiin sa maliliit na hakbang, at alamin muna kung ano ang itsura ng \"tapos na\" bago magsimula.",
  steps: [
    "Read the task twice and underline every action word (send, update, find, check).",
    "Write the steps in order, one action per line.",
    "Ask about anything unclear before you start, in one message.",
    "Do the first step and check it against what the client asked.",
    "Keep a short log of what you did and how long it took.",
    "Report back: what's done, what's next and anything you need from them.",
  ],
  workflow: ["Understand", "Plan", "Ask", "Do", "Check", "Report"],
  mistakes: ["Starting before you understand what 'done' looks like.", "Asking many separate small questions instead of one clear message.", "Not telling the client when something will be late."],
  questions: ["What does 'done' look like for this task?", "When do you need it, and in which time zone?"],
  track: "va-foundations",
};

export interface TaskTerm { term: string; meaning: string }
export interface TaskFlag { level: "high" | "medium"; title: string; text: string }

export interface TaskExplanation {
  categories: TaskCategory[];
  terms: TaskTerm[];
  deadlines: string[];
  flags: TaskFlag[];
  actions: string[];
  questions: string[];
  words: number;
}

const NOT_USEFUL = new Set(["client", "va", "virtual assistant", "lead", "scope"]);

/** The words to look for, for each dictionary entry: "Time zone (EST, PST, AEST…)" gives time zone, EST, PST and AEST. */
function dictionaryKeys(term: string): string[] {
  const keys = term.replace(/…/g, "").split(/\s*[(),/]\s*|\s+vs\s+/i).map((part) => part.trim()).filter((part) => part.length > 1);
  const first = term.split(/\s+/)[0];
  if (/^[A-Z0-9]{2,5}$/.test(first) && !keys.includes(first)) keys.push(first);
  return keys.filter((key) => !NOT_USEFUL.has(key.toLowerCase()));
}

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findTerms(text: string): TaskTerm[] {
  const found: TaskTerm[] = [];
  for (const entry of DICTIONARY) {
    const hit = dictionaryKeys(entry.term).some((key) => {
      const caseSensitive = /^[A-Z0-9]{2,5}$/.test(key);
      return new RegExp(`(^|[^A-Za-z0-9])${escapeRe(key)}(?![A-Za-z0-9])`, caseSensitive ? "" : "i").test(text);
    });
    if (hit) found.push({ term: entry.term, meaning: entry.meaning });
  }
  return found.slice(0, 10);
}

export function findDeadlines(text: string): string[] {
  const notes: string[] = [];
  if (/\bASAP\b/i.test(text)) notes.push("\"ASAP\" means as soon as possible. Ask for an exact time, so you both mean the same thing.");
  if (/\bEOD\b|end of (the )?day/i.test(text)) notes.push("\"EOD\" means end of the day, usually in the client's time zone, not yours. Confirm the exact time.");
  if (/\bEOW\b|end of (the )?week/i.test(text)) notes.push("\"EOW\" means end of the week. Confirm whether that is Friday in their time zone.");
  const when = text.match(/\b(today|tonight|tomorrow|(by|before|on|this|next) (monday|tuesday|wednesday|thursday|friday|saturday|sunday|noon|midnight)|within \d+ (hours?|days?))\b/i);
  if (when) notes.push(`A deadline is mentioned ("${when[0]}"). Put it in your calendar with a reminder a few hours before.`);
  const zones = Array.from(new Set((text.match(/\b(EST|EDT|ET|PST|PDT|PT|CST|CDT|MST|AEST|AEDT|GMT|BST|UTC|PHT|CET|IST)\b/g) ?? [])));
  if (zones.length) notes.push(`Time zone${zones.length > 1 ? "s" : ""} mentioned: ${zones.join(", ")}. Convert to Philippine time (PHT) and write both times in your reply.`);
  else if (/\b\d{1,2}(:\d\d)?\s*(am|pm)\b/i.test(text)) notes.push("A time is mentioned without a time zone. Ask which time zone they mean.");
  return notes;
}

export function findFlags(text: string): TaskFlag[] {
  const flags: TaskFlag[] = [];
  if (/\b(passwords?|passcodes?|otp|one[- ]time (pin|code|password)|2fa code|verification codes?|login details|log-?in details|credentials)\b/i.test(text)) {
    flags.push({ level: "high", title: "Logins and codes", text: "Never send or receive passwords or one-time codes (OTP) in chat or email, and never give anyone your own OTP. Ask the client to share access through a password manager or by adding you as a user (delegate access)." });
  }
  if (/\b(gcash|maya|bank account|send money|wire|pay (a|the|for) (fee|deposit|training|kit)|training fee|starter kit|crypto|wallet|gift cards?)\b/i.test(text)) {
    flags.push({ level: "high", title: "Money is mentioned", text: "A real client never asks you to pay to start, buy gift cards, or move money through your own account. Check the job in the Job Safety Center before you do anything." });
  }
  if (/\b(passport|driver'?s licen[cs]e|sss|tin|philhealth|medical|patients?|credit card|card numbers?|bank details|birth ?days?|home address(es)?)\b/i.test(text)) {
    flags.push({ level: "medium", title: "Private information", text: "This task may involve private information. Use only what the task needs, keep it where the client says, and don't copy it into your own files or tools." });
  }
  if (/\b(fake reviews?|write reviews? for|pretend to be|impersonat\w*|bypass|hack|scrape (private|personal))\b/i.test(text)) {
    flags.push({ level: "high", title: "Check that this is allowed", text: "Writing fake reviews, pretending to be someone else or getting around a website's rules can break laws and platform terms. Ask the client to confirm it's allowed, and say no if it isn't." });
  }
  return flags;
}

/** The sentences that ask for something: they become the to-do list. */
export function findActions(text: string): string[] {
  const verbs = /^(please\s+)?(add|answer|book|check|clean|create|design|draft|edit|email|enter|export|file|find|fix|follow|format|list|make|move|organi[sz]e|plan|post|prepare|proofread|reply|research|review|schedule|send|set up|share|sort|summari[sz]e|tag|update|upload|write)\b/i;
  const pieces = text
    .replace(/([.!?])\s+/g, "$1\n")
    .split(/\n+|;\s*/)
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length > 3 && line.length < 240);
  const seen = new Set<string>();
  const actions: string[] = [];
  for (const line of pieces) {
    const clean = line.replace(/^(can you|could you|would you|i need you to|i'd like you to|kindly|pls)\s+/i, "");
    if (!verbs.test(clean)) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    actions.push(clean.charAt(0).toUpperCase() + clean.slice(1));
    if (actions.length >= 10) break;
  }
  return actions;
}

export function explainTask(text: string): TaskExplanation {
  const trimmed = text.trim();
  const scored = TASK_CATEGORIES
    .map((category) => ({ category, hits: (trimmed.match(new RegExp(category.match.source, "gi")) ?? []).length }))
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  const top = scored.length ? scored.slice(0, scored.length > 1 && scored[1].hits >= Math.max(2, scored[0].hits / 2) ? 2 : 1).map((entry) => entry.category) : [GENERAL_CATEGORY];
  const questions = Array.from(new Set([...top.flatMap((category) => category.questions), "What does 'done' look like, and when do you need it?"])).slice(0, 4);
  return {
    categories: top,
    terms: findTerms(trimmed),
    deadlines: findDeadlines(trimmed),
    flags: findFlags(trimmed),
    actions: findActions(trimmed),
    questions,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
  };
}

/** A ready message asking the client the clarifying questions in one go. */
export function questionsMessage(questions: string[]): string {
  return ["Hi [Client's name],", "", "Thank you for the task. Before I start, a few quick questions so I get it right the first time:", ...questions.map((q, i) => `${i + 1}. ${q}`), "", "I'll start as soon as I hear back.", "", "Kind regards,", "[Your name]"].join("\n");
}

export interface DraftCheck { id: string; label: string; ok: boolean; tip: string }

/** Checks a draft for the things a client notices first. Simple rules, not a judgement of quality. */
export function reviewDraft(text: string, kind: "message" | "document"): DraftCheck[] {
  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed.replace(/([.!?])\s+/g, "$1\n").split(/\n+/).filter((s) => s.trim());
  const longSentences = sentences.filter((s) => s.split(/\s+/).length > 30).length;
  const shouting = (trimmed.match(/\b[A-Z]{5,}\b/g) ?? []).filter((w) => !/^(HTTPS?|ASAP)$/.test(w)).length;
  const checks: DraftCheck[] = [];
  if (kind === "message") {
    checks.push({ id: "greeting", label: "Starts with a greeting", ok: /^\s*(hi|hello|dear|good (morning|afternoon|evening)|hey)\b/i.test(trimmed), tip: "Start with \"Hi [name],\" so it reads as friendly and personal." });
    checks.push({ id: "signoff", label: "Ends with a polite sign-off", ok: /\b(thank you|thanks|best regards|kind regards|regards|best|cheers|sincerely|salamat)\b[\s\S]{0,60}$/i.test(trimmed), tip: "Close with \"Thank you\" or \"Kind regards\" and your name." });
    checks.push({ id: "length", label: "Short enough to read on a phone", ok: wordCount >= 15 && wordCount <= 220, tip: wordCount < 15 ? "It's very short. Add the details the reader needs: what, when and the next step." : "It's long. Cut it to the key points; most client messages are under 200 words." });
    checks.push({ id: "next", label: "Says the next step", ok: /\b(i will|i'll|next|by (monday|tuesday|wednesday|thursday|friday|today|tomorrow|eod)|let me know|please (reply|confirm|check)|could you|can you)\b/i.test(trimmed), tip: "Tell the reader what happens next or what you need from them." });
  } else {
    checks.push({ id: "headings", label: "Has headings or a clear structure", ok: /^(#{1,3}\s|\d+[.)]\s|[A-Z][^.!?\n]{2,60}:?\s*$)/m.test(trimmed) || /\n\s*[-*•]\s/.test(trimmed), tip: "Add short headings or numbered steps so it's easy to scan." });
    checks.push({ id: "length", label: "Has enough detail", ok: wordCount >= 40, tip: "It's very short for a document. Add the steps or details the reader needs." });
  }
  checks.push({ id: "placeholders", label: "No leftover placeholders", ok: !/\[[^\]]{1,40}\]|\{\{|\}\}|\bXXX+\b|\bTBD\b|\blorem ipsum\b/i.test(trimmed), tip: "Replace every [placeholder], XXX or TBD with the real detail before you send." });
  checks.push({ id: "caps", label: "No shouting in capitals", ok: shouting < 2, tip: "Words in ALL CAPS read like shouting. Use bold or plain words instead." });
  checks.push({ id: "sentences", label: "Sentences are easy to follow", ok: longSentences === 0, tip: `${longSentences} sentence${longSentences === 1 ? " is" : "s are"} over 30 words. Split long sentences in two.` });
  checks.push({ id: "exclaim", label: "Calm punctuation", ok: !/[!?]{2,}/.test(trimmed) && (trimmed.match(/!/g) ?? []).length <= 2, tip: "Use at most one or two exclamation marks, and never \"!!\" or \"?!\"." });
  checks.push({ id: "repeat", label: "No doubled words", ok: !/\b(\w+)\s+\1\b/i.test(trimmed.replace(/\b(that that|had had)\b/gi, "")), tip: "A word appears twice in a row (like \"the the\"). Read it once more aloud." });
  checks.push({ id: "asap", label: "Gives a real time instead of \"ASAP\"", ok: !/\bASAP\b/i.test(trimmed), tip: "Say when exactly, for example \"by 3 PM EST today\"." });
  return checks;
}

export const TASK_EXAMPLES: { label: string; text: string }[] = [
  {
    label: "Inbox clean-up",
    text: "Hi! Can you go through my Gmail inbox today? Please label anything from clients as 'Clients', archive newsletters, and draft replies to the 3 supplier emails from this week. Don't send them yet, I'll check first. Send me an EOD report. Thanks! — Rachel (fictional)",
  },
  {
    label: "Spreadsheet",
    text: "Please clean up the attached Google Sheet of 200 contacts. Remove duplicates, fix the names so they're in proper case, and put all phone numbers in one format. If an email looks wrong, highlight it. Need it by Friday 5 PM EST. — Dan (fictional)",
  },
  {
    label: "Social posts",
    text: "Can you make 5 Instagram posts in Canva for our coffee shop's holiday promo? Use our brand kit. Write captions with hashtags and a call to action, and put them in the content calendar. I want to approve them before anything is posted. — Mia (fictional)",
  },
  {
    label: "Scheduling",
    text: "Please book a 30-minute Zoom with our supplier in Sydney next week, sometime between 9 AM and 12 noon AEST. Check my calendar for clashes and send the invite with an agenda. My login is in the email I sent, plus the OTP I'll forward. — Paolo (fictional)",
  },
];
