// Built-in practice questions, written by people (not AI), for remote and VA roles.
// Shown with the label "From the question bank". Fresh AI questions are a separate button.

import type { CoachQuestion, Difficulty, QuestionType } from "../../shared/coach";

export const ROLES = [
  "General Virtual Assistant",
  "Social Media Manager",
  "Customer Support",
  "Executive Assistant",
  "E-commerce Assistant",
  "Bookkeeping Assistant",
  "Lead Generation Specialist",
  "Content Writer",
  "Graphic Design VA",
  "Video Editing VA",
  "Real Estate VA",
  "Data Entry VA",
] as const;

type Item = [text: string, lookFor: string];
type Bank = Record<Difficulty, Item[]>;

const GENERAL: Record<Exclude<QuestionType, "technical">, Bank> = {
  intro: {
    beginner: [
      ["Tell me about yourself.", "A short story: what you do now, what you learned before, and why you want this job. About one minute."],
      ["Walk me through your background.", "The parts of your past that connect to this job, in order, ending with why you applied."],
      ["Introduce yourself in one minute.", "Name, what you're good at, one proof (a project or result), and what you want to do next."],
    ],
    intermediate: [
      ["Tell me about yourself and why you're a good fit for this role.", "Your story plus two or three skills that match the job post, each with a quick example."],
      ["What should I know about you that isn't on your resume?", "Something real and relevant: how you work, a practice project, a habit that makes you reliable."],
      ["How would a past teacher, boss or client describe you?", "Two or three qualities with a short example for one of them. Honest, not boastful."],
    ],
    advanced: [
      ["Give me your 60-second pitch: why should we hire you over other applicants?", "A clear value statement, proof, and how you'll make the client's life easier in the first month."],
      ["Tell me about yourself in a way that shows how you've grown in the last two years.", "Where you started, what you learned on purpose, and what you can do now that you couldn't before."],
      ["Summarise your career so far and where this job fits in it.", "A clear thread through your experience and a believable reason this role is the next step."],
    ],
  },
  hr: {
    beginner: [
      ["Why do you want to work as a virtual assistant?", "A real reason (helping businesses, using your organising skills) more than just 'work from home'."],
      ["What are your strengths?", "One or two strengths that matter for this job, each with a small example."],
      ["What hours can you work, and are you okay with a different time zone?", "Clear availability, honest limits, and how you stay reachable."],
      ["Why did you apply for this job?", "Something specific about the job or business, and how your skills match it."],
    ],
    intermediate: [
      ["What is your biggest weakness?", "A real but not job-breaking weakness, and the steps you are already taking to improve it."],
      ["What are your salary expectations?", "A researched range or rate, said calmly, with openness to discuss the full role."],
      ["Where do you see yourself in two years?", "Growth that fits the role: more skills, more responsibility, long-term with the client."],
      ["Why are you leaving your current job, or why are you looking now?", "Positive and forward-looking. No complaining about past bosses."],
    ],
    advanced: [
      ["This role has little supervision. Why should I trust you to work on your own?", "Proof of self-management: routines, tools, how you report progress without being asked."],
      ["What would make you leave a client after a few months?", "Honest values (clear communication, fair treatment) without sounding difficult."],
      ["We have other applicants with more experience. Why choose you?", "Your edge: speed of learning, reliability, specific skills, and proof from practice projects."],
    ],
  },
  behavioral: {
    beginner: [
      ["Tell me about a time you had to learn something new quickly.", "STAR: the situation, what you needed to learn, the steps you took, and how it turned out."],
      ["Tell me about a time you made a mistake. What did you do?", "Owning the mistake, fixing it, telling the right person, and what you changed afterwards."],
      ["Describe a time you helped someone solve a problem.", "A real example with what you did yourself and the result for the other person."],
    ],
    intermediate: [
      ["Tell me about a time you had too many tasks and not enough time.", "How you prioritised, who you told, and the result. Tools or lists you used."],
      ["Describe a time you received criticism. How did you respond?", "Listening without defending, the change you made, and what you learned."],
      ["Tell me about a time you worked with someone who was hard to work with.", "Staying professional, a specific action you took, and a fair result."],
    ],
    advanced: [
      ["Tell me about a time you noticed a problem before anyone asked you to fix it.", "Initiative: what you spotted, how you checked it, what you proposed, and the measurable result."],
      ["Describe a time you had to deliver bad news to a client or boss.", "Telling them early, being clear, offering options, and keeping trust."],
      ["Tell me about a project you're proud of. What exactly was your part?", "Specific actions you personally took (\"I\", not only \"we\") and a clear result."],
    ],
  },
  situational: {
    beginner: [
      ["What would you do if you didn't understand a task your client gave you?", "Ask clear questions early, repeat back your understanding, and confirm before starting."],
      ["What would you do if your internet went down during work hours?", "A backup plan (mobile data, a café), telling the client quickly, and catching up."],
      ["What would you do if you finished all your tasks early?", "Report it, offer to help, or improve something useful, not just wait."],
    ],
    intermediate: [
      ["What would you do if two clients needed urgent work at the same time?", "Check real deadlines, communicate honestly with both, and agree on an order."],
      ["What would you do if a customer sent an angry message about a late order?", "Stay calm, apologise for the experience, give facts and a next step, follow up."],
      ["What would you do if you realised you'd sent the wrong file to a client?", "Tell them right away, send the right file, and explain how you'll prevent it."],
    ],
    advanced: [
      ["Your client asks for something you think is a bad idea. What do you do?", "Share your concern respectfully with a reason and an alternative, then respect their decision."],
      ["You're asked to do something you've never done, with a tight deadline. How do you handle it?", "Be honest about your level, make a quick plan, learn fast, and give progress updates."],
      ["A client keeps changing instructions and the work is falling behind. What would you do?", "Write down the changes, agree on priorities, and set clear expectations about deadlines."],
    ],
  },
};

const TECHNICAL: Record<string, Bank> = {
  "Graphic Design VA": {
    beginner: [["Which design tools do you use, and what have you made with them?", "Canva or another tool, plus two real or practice designs you made."], ["How do you keep a client's designs on brand?", "A brand kit: logo, colours and fonts saved and used every time."]],
    intermediate: [["A client sends a vague request: 'Make it pop.' What do you do?", "Ask two or three clear questions, show options, and confirm before final files."], ["How do you prepare files for Instagram, a flyer and a website banner?", "The right size for each, the right file type, and clear file names."]],
    advanced: [["How do you handle a client who asks for many rounds of changes?", "Agree the number of revisions up front, group feedback, and explain extra rounds politely."], ["How would you set up a reusable template system for a client's weekly posts?", "Brand kit, locked templates, a naming system and a short guide."]],
  },
  "Video Editing VA": {
    beginner: [["Which editing apps do you use, and what have you edited?", "CapCut or another app, plus one or two real or practice edits."], ["How do you add captions to a short video?", "Auto-captions, then checking every word, timing and line breaks by hand."]],
    intermediate: [["How do you turn a 20-minute video into three short clips?", "Find strong moments, cut to 30 to 60 seconds, add a hook, captions and the right size."], ["How do you organise footage and project files for a client?", "Clear folders, file names with dates, and a backup in the cloud."]],
    advanced: [["How do you keep a consistent style across a client's videos?", "A style guide: fonts, colours, intro and outro, music rules and caption style."], ["A client needs edits back in 24 hours. How do you plan it?", "Confirm scope, edit in passes, send a draft early, and leave time for one round of changes."]],
  },
  "Real Estate VA": {
    beginner: [["What real estate tasks can you help an agent with?", "Listings, lead follow-up, scheduling showings, and keeping the CRM up to date."], ["How would you follow up with a new property lead?", "A quick, friendly message, a question about what they need, and logging it in the CRM."]],
    intermediate: [["How do you prepare a new property listing?", "Collect details and photos, write a clear description, check facts, and post it on the right sites."], ["How do you manage an agent's calendar of showings?", "Confirm times with everyone, add addresses and notes, and send reminders."]],
    advanced: [["How would you organise a lead list of 500 contacts for an agent?", "Clean duplicates, tag by stage and source, set follow-up dates and report weekly."], ["What would you check before a listing goes live?", "Price, address, photos, room details, spelling, and that the agent approved it."]],
  },
  "Data Entry VA": {
    beginner: [["How do you make sure your data entry is accurate?", "Work in batches, double-check against the source, and use simple checks like counts."], ["Which tools have you used for data entry?", "Google Sheets, Excel or forms, and one task you did with each."]],
    intermediate: [["How would you clean a spreadsheet with duplicates and messy names?", "Remove duplicates, trim spaces, fix capitals, split columns, and keep a copy of the original."], ["How fast do you type, and how do you keep accuracy at speed?", "Your real speed if you know it, and the checks you use so speed doesn't cause errors."]],
    advanced: [["How would you check 2,000 rows of data for errors?", "Filters, conditional formatting, counts and spot checks, and a short report of what you fixed."], ["How do you protect private data you're entering?", "Only the access you need, no copies on personal devices, and following the client's rules."]],
  },
  "General Virtual Assistant": {
    beginner: [["How do you keep track of your tasks and deadlines?", "A real system: a to-do app, calendar, or spreadsheet, and how you check it daily."], ["Which tools have you used for email and calendars?", "Specific tools (Gmail, Google Calendar, Outlook) and what you did with them."]],
    intermediate: [["How would you organise a busy client's inbox?", "Labels or folders, filters, templates, and a routine for urgent emails."], ["How do you schedule a meeting across three time zones?", "Checking time zones with a tool, offering options, and sending a clear invite."]],
    advanced: [["How would you document a process so another assistant can do it without you?", "Step-by-step SOPs, screenshots or videos, and testing that someone else can follow it."], ["How do you decide what to handle yourself versus what to ask your client?", "Clear rules: decisions within your scope, and escalating money, legal or big decisions."]],
  },
  "Social Media Manager": {
    beginner: [["How would you plan a week of posts for a small business?", "Goals, a simple calendar, a mix of post types, and scheduling tools."], ["Which tools do you use to make and schedule posts?", "Real tools (Canva, Meta Business Suite, Buffer) and what you did with them."]],
    intermediate: [["How do you measure if a post is working?", "Reach, engagement, clicks or messages, and what you change based on them."], ["How would you reply to a negative comment on a client's page?", "Calm, public acknowledgment, moving details to private message, and following up."]],
    advanced: [["How would you grow an account that has stopped growing?", "Review data, test new formats, post timing, and one clear experiment at a time."], ["How do you keep a brand's voice consistent across platforms?", "A short brand guide, examples of do and don't, and checking posts against it."]],
  },
  "Customer Support": {
    beginner: [["How do you handle a customer who is upset?", "Listen, acknowledge the feeling, solve or explain the next step, and stay polite."], ["What makes a good support reply?", "Friendly, clear, answers the question fully, and gives a next step."]],
    intermediate: [["How do you handle a question you don't know the answer to?", "Honesty, checking the knowledge base or asking a teammate, and a promised follow-up time."], ["Which helpdesk tools have you used, or how would you learn one quickly?", "Named tools (Zendesk, Freshdesk, Gorgias) or a clear plan to learn."]],
    advanced: [["How would you reduce the number of repeated questions customers ask?", "Spotting patterns, writing help articles or macros, and telling the team about product issues."], ["A customer demands a refund the policy doesn't allow. What do you say?", "Empathy, explaining the policy simply, offering what you can, and escalating if needed."]],
  },
  "Executive Assistant": {
    beginner: [["How do you manage someone else's calendar?", "Clear rules, buffer time, confirming meetings, and avoiding double bookings."], ["How do you handle confidential information?", "Need-to-know only, secure tools, and never sharing outside work."]],
    intermediate: [["How would you prepare your boss for a busy day of meetings?", "A short daily brief: agenda, links, notes, and what they need to decide."], ["How do you book travel for an executive?", "Preferences, comparing options, a clear itinerary, and backup plans."]],
    advanced: [["How do you protect an executive's time from low-priority requests?", "Clear criteria, polite redirection, and batching or delegating requests."], ["Tell me how you would take over an executive's email for a week.", "Agreed rules, templates, a summary of what you handled, and escalation for key emails."]],
  },
  "E-commerce Assistant": {
    beginner: [["How would you upload a new product to an online store?", "Title, photos, description, price, stock, and checking it looks right on mobile."], ["What would you check before an order ships?", "Address, items, payment status, and customer notes."]],
    intermediate: [["How do you write a product description that sells?", "Who it's for, key benefits, simple details, and keywords people search for."], ["How would you handle an order that arrived damaged?", "Apologise, ask for a photo, offer a replacement or refund per policy, and log it."]],
    advanced: [["How would you keep stock levels accurate across two sales channels?", "One source of truth, syncing tools, regular checks, and low-stock alerts."], ["How would you find out why sales dropped last month?", "Compare traffic, conversion, prices, stock-outs and reviews, then test one fix."]],
  },
  "Bookkeeping Assistant": {
    beginner: [["What does bank reconciliation mean, in simple words?", "Checking that the books match the bank statement and finding any difference."], ["Which bookkeeping or spreadsheet tools have you used?", "Named tools (QuickBooks, Xero, Excel, Google Sheets) and tasks you did."]],
    intermediate: [["How do you categorise expenses correctly?", "Using the chart of accounts, checking receipts, and asking when unsure."], ["What would you do if the books don't match the bank by a small amount?", "Check dates, duplicates and fees step by step, and never force a fake balance."]],
    advanced: [["How do you make sure your numbers are accurate before month-end?", "Checklists, reconciling all accounts, reviewing unusual items, and documenting."], ["How would you set up a simple monthly report for a small business owner?", "Income, expenses, profit and cash, in plain words, with one or two insights."]],
  },
  "Lead Generation Specialist": {
    beginner: [["How would you find potential clients for a business?", "Defining the ideal customer, searching LinkedIn or directories, and checking details."], ["Which tools have you used to build lead lists?", "Named tools (LinkedIn, Apollo, Google Sheets) and how you used them."]],
    intermediate: [["How do you check that a lead's contact details are correct?", "Verifying emails, matching company sites, and removing duplicates."], ["How would you write a first outreach message?", "Short, personal, about their problem, with one clear question."]],
    advanced: [["How would you improve a campaign with a low reply rate?", "Check the list quality, test subject lines and messages, and change one thing at a time."], ["How do you stay within privacy and anti-spam rules when contacting leads?", "Business contacts only, honest sender details, easy opt-out, following local rules."]],
  },
  "Content Writer": {
    beginner: [["How do you research a topic you don't know well?", "Trusted sources, taking notes, checking facts, and writing in your own words."], ["How do you make sure your writing has no mistakes?", "Reading aloud, a grammar tool, and checking facts and names."]],
    intermediate: [["How do you write for a brand's voice?", "Reading their past content, a style guide, and matching tone and words."], ["How do you handle a client's edits on your article?", "Welcoming them, asking about unclear points, and learning their preferences."]],
    advanced: [["How do you write an article that ranks on Google and still reads well?", "Search intent, natural keywords, helpful structure, and real value for readers."], ["How do you plan a month of content for a client?", "Goals, audience questions, a calendar, and a mix of content types."]],
  },
};

const GENERIC_TECHNICAL: Bank = {
  beginner: [["Which tools do you use for this kind of work?", "Specific tools and one thing you did with each."], ["How do you check your work before sending it?", "A simple checklist: accuracy, instructions followed, presentation."]],
  intermediate: [["Walk me through how you would do a typical task in this role.", "Clear steps from start to finish, including how you check quality."], ["How do you learn a new tool quickly?", "Official tutorials, practice on a test project, and asking good questions."]],
  advanced: [["How would you improve the way this work is done?", "Spot a slow or error-prone step, suggest a better process or tool, and measure it."], ["How do you report your progress to a client?", "Regular short updates: done, next, blockers, and results."]],
};

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

/** Questions from the bank for one type and level. "Mixed" draws from every type. */
export function bankQuestions(role: string, type: QuestionType | "mixed", difficulty: Difficulty): CoachQuestion[] {
  const make = (t: QuestionType, [text, lookFor]: Item): CoachQuestion => ({ id: `bank-${t}-${difficulty}-${slug(text)}`, text, lookFor, type: t, difficulty, role, source: "bank" });
  const technical = TECHNICAL[role] ?? GENERIC_TECHNICAL;
  const fromType = (t: QuestionType) => (t === "technical" ? technical[difficulty] : GENERAL[t][difficulty]).map((item) => make(t, item));
  if (type !== "mixed") return fromType(type);
  // Mixed: one of each type, in a natural interview order.
  const order: QuestionType[] = ["intro", "hr", "behavioral", "situational", "technical"];
  return order.map((t) => fromType(t)[0]).filter(Boolean);
}

/** Every bank question, for search and tests. */
export function allBankQuestions(): CoachQuestion[] {
  const types: QuestionType[] = ["intro", "hr", "behavioral", "situational", "technical"];
  const levels: Difficulty[] = ["beginner", "intermediate", "advanced"];
  return ROLES.flatMap((role) => levels.flatMap((level) => types.flatMap((type) => bankQuestions(role, type, level))));
}
