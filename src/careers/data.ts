// Content for the 15 career tools. Everything here is general guidance written for beginners.
// Businesses and people in examples are fictional. No invented statistics, rates or results.

export interface NicheQuestion {
  q: string;
  options: { label: string; tracks: string[] }[];
}

export const NICHE_QUESTIONS: NicheQuestion[] = [
  { q: "Which task would you happily do for an hour?", options: [
    { label: "Sorting emails and planning a calendar", tracks: ["executive-assistant", "va-foundations", "project-coordination"] },
    { label: "Replying to customers kindly and solving their problem", tracks: ["customer-support", "customer-success-onboarding"] },
    { label: "Making a social post or a simple graphic", tracks: ["social-media", "canva-design-va", "content-email"] },
    { label: "Looking things up and putting them in a neat sheet", tracks: ["data-research-va", "lead-generation", "ai-research-workflows"] },
  ]},
  { q: "Which of these do you already use comfortably?", options: [
    { label: "Gmail, Google Docs and Sheets", tracks: ["google-workspace", "va-foundations", "bookkeeping-support"] },
    { label: "Facebook, Instagram or TikTok", tracks: ["social-media", "short-video-editing-va"] },
    { label: "Canva or a photo editing app", tracks: ["canva-design-va", "social-media"] },
    { label: "Online shops like Shopee, Lazada or Amazon (as a buyer is fine)", tracks: ["ecommerce", "amazon-marketplace-va"] },
  ]},
  { q: "How do you feel about talking on calls?", options: [
    { label: "I enjoy it", tracks: ["customer-support", "lead-generation", "client-discovery"] },
    { label: "Okay sometimes, I prefer chat or email", tracks: ["executive-assistant", "remote-communication", "customer-success-onboarding"] },
    { label: "I'd rather work quietly behind the scenes", tracks: ["data-research-va", "bookkeeping-support", "accessible-documents", "wordpress-support-va"] },
  ]},
  { q: "Which kind of detail do you notice most?", options: [
    { label: "Numbers and records that don't add up", tracks: ["bookkeeping-support", "ecommerce", "data-research-va"] },
    { label: "Text that is unclear or has typos", tracks: ["content-email", "remote-communication", "accessible-documents"] },
    { label: "Designs that look crooked or messy", tracks: ["canva-design-va", "short-video-editing-va"] },
    { label: "Steps in a process that could be automatic", tracks: ["automation-va", "crm-email-va", "ai-research-workflows"] },
  ]},
  { q: "Which industry interests you?", options: [
    { label: "Property and real estate", tracks: ["real-estate"] },
    { label: "Clinics and health (admin side only)", tracks: ["medical-admin"] },
    { label: "Online courses, podcasts and creators", tracks: ["course-community-va", "podcast-youtube-va", "event-webinar-operations"] },
    { label: "Recruitment, HR or travel", tracks: ["recruitment-hr-va", "travel-concierge-va"] },
    { label: "No preference yet", tracks: ["va-foundations", "executive-assistant"] },
  ]},
  { q: "How much time can you give each week right now?", options: [
    { label: "Under 10 hours", tracks: ["va-foundations", "canva-design-va", "data-research-va"] },
    { label: "10–20 hours", tracks: ["social-media", "customer-support", "executive-assistant"] },
    { label: "20+ hours", tracks: ["project-coordination", "customer-success-onboarding", "lead-generation"] },
  ]},
];

export const SKILLS = [
  { id: "email", label: "Professional email writing", track: "remote-communication" },
  { id: "sheets", label: "Google Sheets or Excel basics", track: "google-workspace" },
  { id: "calendar", label: "Calendar and time-zone scheduling", track: "executive-assistant" },
  { id: "files", label: "Organising files and folders in the cloud", track: "google-workspace" },
  { id: "tasks", label: "Task tracking (Trello, Asana, ClickUp…)", track: "project-coordination" },
  { id: "canva", label: "Simple designs in Canva", track: "canva-design-va" },
  { id: "social", label: "Planning social media posts", track: "social-media" },
  { id: "support", label: "Calm, helpful customer replies", track: "customer-support" },
  { id: "research", label: "Web research and fact-checking", track: "data-research-va" },
  { id: "typing", label: "Accurate typing and data entry", track: "data-research-va" },
  { id: "privacy", label: "Protecting passwords and private data", track: "va-foundations" },
  { id: "english", label: "Clear spoken English on calls", track: "remote-communication" },
] as const;

export interface FreeTool { name: string; category: string; use: string; url: string }

/** Official home pages only. Free plans change, so the tool page reminds people to check. */
export const FREE_TOOLS: FreeTool[] = [
  { name: "Gmail", category: "Email & calendar", use: "A professional-looking email for applications and practice.", url: "https://mail.google.com" },
  { name: "Google Calendar", category: "Email & calendar", use: "Scheduling, time zones and meeting invites.", url: "https://calendar.google.com" },
  { name: "Google Docs", category: "Documents", use: "Briefs, SOPs, reports and portfolio write-ups.", url: "https://docs.google.com" },
  { name: "Google Sheets", category: "Documents", use: "Trackers, lead lists, schedules and simple reports.", url: "https://sheets.google.com" },
  { name: "Google Drive", category: "Documents", use: "Shared folders for client files.", url: "https://drive.google.com" },
  { name: "Canva", category: "Design & video", use: "Social posts, flyers, slides and simple brand kits.", url: "https://www.canva.com" },
  { name: "CapCut", category: "Design & video", use: "Short vertical videos and captions.", url: "https://www.capcut.com" },
  { name: "Trello", category: "Tasks & projects", use: "Simple boards for tasks and content calendars.", url: "https://trello.com" },
  { name: "Asana", category: "Tasks & projects", use: "Task lists with owners and due dates.", url: "https://asana.com" },
  { name: "ClickUp", category: "Tasks & projects", use: "Tasks, docs and SOPs in one place.", url: "https://clickup.com" },
  { name: "Notion", category: "Tasks & projects", use: "Personal wiki, notes and simple databases.", url: "https://www.notion.so" },
  { name: "Slack", category: "Communication", use: "Team chat many clients already use.", url: "https://slack.com" },
  { name: "Zoom", category: "Communication", use: "Interviews and client calls.", url: "https://zoom.us" },
  { name: "Google Meet", category: "Communication", use: "Interviews and client calls in the browser.", url: "https://meet.google.com" },
  { name: "Loom", category: "Communication", use: "Short screen recordings to explain your work.", url: "https://www.loom.com" },
  { name: "Grammarly", category: "Writing", use: "Spelling and grammar checks before you send.", url: "https://www.grammarly.com" },
  { name: "HubSpot CRM", category: "Sales & marketing", use: "Contact lists and simple sales pipelines.", url: "https://www.hubspot.com" },
  { name: "Mailchimp", category: "Sales & marketing", use: "Email newsletters and simple automations.", url: "https://mailchimp.com" },
  { name: "Bitwarden", category: "Security", use: "A password manager so you never share passwords in chat.", url: "https://bitwarden.com" },
  { name: "Clockify", category: "Time tracking", use: "Track time per task to price your work honestly.", url: "https://clockify.me" },
];

export interface ScamRule { id: string; pattern: RegExp; title: string; why: string; severity: "high" | "medium" }

export const SCAM_RULES: ScamRule[] = [
  { id: "fee", pattern: /(registration|training|processing|starter|activation|membership)\s*(fee|kit|payment)|pay\s+(a|the)?\s*fee|deposit\s+first/i, title: "Asks you to pay to get the job", why: "Real clients pay you. A fee to apply, train or 'activate' your account is the most common job scam.", severity: "high" },
  { id: "telegram", pattern: /telegram|whats\s?app\s+only|signal\s+app|text\s+(me|us)\s+(on|at)\s+\+?\d/i, title: "Moves you off the platform to a chat app", why: "Scammers move fast to private chat so the job platform can't protect you. Keep talking on the platform until there's a contract.", severity: "medium" },
  { id: "id", pattern: /(send|upload|provide).{0,30}(valid\s+)?(id|passport|selfie|bank\s+details|otp|one[- ]time\s+pin)/i, title: "Wants IDs, bank details or codes early", why: "Never send IDs, selfies with ID, OTPs or bank logins before a verified contract. OTPs should never be shared at all.", severity: "high" },
  { id: "check", pattern: /(check|cheque).{0,40}(deposit|equipment)|buy\s+(gift\s*cards|equipment).{0,30}(reimburs|refund)/i, title: "Fake cheque or 'buy equipment, we'll refund you'", why: "You pay real money, the cheque or refund never clears. A classic overpayment scam.", severity: "high" },
  { id: "pay", pattern: /(earn|make)\s+(₱|php|\$|usd)?\s?\d{2,3},?\d{3}.{0,20}(week|day)|no\s+experience.{0,30}(high|huge)\s+pay|guaranteed\s+income/i, title: "Pay that sounds too good for no experience", why: "Very high pay for simple beginner work is used to rush you. Compare it with similar real job posts.", severity: "medium" },
  { id: "crypto", pattern: /crypto|usdt|bitcoin|investment\s+task|recharge|commission\s+tasks?|like\s+and\s+(earn|get\s+paid)/i, title: "Task or crypto 'jobs'", why: "'Like and earn', 'recharge' and crypto task jobs usually ask you to deposit money to unlock earnings.", severity: "high" },
  { id: "vague", pattern: /no\s+interview|hired\s+immediately|start\s+today\s+no\s+questions/i, title: "Hiring without any interview", why: "Legitimate clients want to talk to you first. Instant hiring with no questions is a warning sign.", severity: "medium" },
  { id: "password", pattern: /(share|send|give).{0,25}(your|the)?\s*(password|login|credentials)/i, title: "Asks for passwords in chat", why: "Access should be shared through proper invites or a password manager, never as plain text in chat.", severity: "medium" },
];

export const SAFETY_HABITS = [
  "Never pay to get a job, a training slot or an 'account activation'.",
  "Keep conversations on the job platform until there is a clear written agreement.",
  "Look up the business: website, social pages, reviews, and whether the person's name matches.",
  "Never share OTPs, bank logins or IDs in chat. Real onboarding uses proper forms after a contract.",
  "Use a separate email for job hunting and a password manager for client access.",
  "If you lost money, contact your bank or e-wallet immediately and report it to the platform and the authorities.",
];

export interface MessageTemplate { id: string; label: string; fields: string[]; friendly: string; formal: string }

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  { id: "intro", label: "Introduce yourself to a new client", fields: ["Client name", "Your name", "Service"], friendly: "Hi {Client name}! I'm {Your name}, and I'm excited to help with {Service}. To get started smoothly, could you share the tools you use and your top priority this week? I'll send a short plan by end of day.", formal: "Good day, {Client name}. My name is {Your name} and I will be supporting you with {Service}. To begin, may I ask which tools your team uses and what your highest priority is this week? I will share a brief work plan by the end of the day." },
  { id: "update", label: "Daily or end-of-day update", fields: ["Client name", "Done today", "Next", "Question"], friendly: "Hi {Client name}, quick update!\n✅ Done: {Done today}\n➡️ Next: {Next}\n❓ One question: {Question}\nThanks!", formal: "Hello {Client name},\n\nEnd-of-day update:\n• Completed: {Done today}\n• Next steps: {Next}\n• Question for you: {Question}\n\nBest regards" },
  { id: "clarify", label: "Ask about unclear instructions", fields: ["Client name", "Task", "Question 1", "Question 2"], friendly: "Hi {Client name}, I'm starting on {Task}. Before I do, two quick questions so I get it right: 1) {Question 1} 2) {Question 2}. Thanks!", formal: "Hello {Client name}, before I proceed with {Task}, may I confirm two points: (1) {Question 1} (2) {Question 2}. Thank you." },
  { id: "delay", label: "Warn early about a delay", fields: ["Client name", "Task", "Reason", "New time"], friendly: "Hi {Client name}, heads up: {Task} will take a bit longer because {Reason}. I can have it ready by {New time}. Does that still work for you?", formal: "Hello {Client name}, I want to let you know early that {Task} needs more time because {Reason}. I can deliver it by {New time}. Please let me know if this works or if you would like me to prioritise differently." },
  { id: "mistake", label: "Own a mistake", fields: ["Client name", "What happened", "Fix", "Prevention"], friendly: "Hi {Client name}, I made a mistake: {What happened}. I've already {Fix}. To make sure it doesn't happen again, I'll {Prevention}. Sorry about that!", formal: "Hello {Client name}, I need to flag an error on my side: {What happened}. I have corrected it by {Fix}. Going forward, I will {Prevention}. I apologise for the inconvenience." },
  { id: "scope", label: "A request outside the agreed work", fields: ["Client name", "New request", "Agreed work"], friendly: "Hi {Client name}, happy to look at {New request}! It's outside what we agreed ({Agreed work}), so let's confirm time and rate before I start. Want me to send a quick estimate?", formal: "Hello {Client name}, thank you for the request regarding {New request}. As this falls outside our agreed scope ({Agreed work}), may I send an estimate of time and cost for your approval before starting?" },
  { id: "invoice", label: "Friendly invoice reminder", fields: ["Client name", "Invoice", "Due date"], friendly: "Hi {Client name}, just a gentle reminder that invoice {Invoice} was due on {Due date}. Let me know if you need anything from me to process it. Thank you!", formal: "Hello {Client name}, this is a courteous reminder that invoice {Invoice} was due on {Due date}. Please let me know if any details are needed to complete payment. Thank you." },
  { id: "followup", label: "Follow up on an application", fields: ["Client name", "Role", "Date applied"], friendly: "Hi {Client name}, I applied for the {Role} role on {Date applied} and wanted to check in. I'm still very interested and happy to do a short paid test task if that helps. Thanks for your time!", formal: "Hello {Client name}, I am following up on my application for the {Role} position submitted on {Date applied}. I remain very interested and would be glad to provide any additional information. Thank you for your consideration." },
];

export interface OnboardingStep { situation: string; options: string[]; best: number; feedback: string }

/** Day one with a fictional client: Mabuhay Wellness (a made-up yoga studio). */
export const ONBOARDING_STEPS: OnboardingStep[] = [
  { situation: "Your new fictional client, Mabuhay Wellness, sends a welcome message and says: 'Excited to have you! Let me know what you need.' What do you send back?", options: ["'Thanks! I'll wait for your instructions.'", "A short list: the tools you use, access I'll need, your top 3 priorities, and the best time to check in daily.", "'What's my salary again?'"], best: 1, feedback: "Clients love a VA who leads the onboarding. A short, specific list saves everyone time." },
  { situation: "The owner wants to give you access to the studio's email by sending the password in chat.", options: ["Accept it and save it in your notes app.", "Suggest adding you as a delegate or sharing it through a password manager instead.", "Refuse to access email at all."], best: 1, feedback: "Delegated access or a password manager protects both of you. Plain-text passwords in chat get leaked." },
  { situation: "You're asked to 'clean up the class schedule' but it's not clear what 'clean up' means.", options: ["Reorganise everything the way you like it.", "Ask what result they want: fewer classes, clearer names, or fixing conflicts?", "Do nothing until they explain again."], best: 1, feedback: "Asking one clear question beats guessing. It shows care, not weakness." },
  { situation: "By 4 PM you've finished two of three tasks. The third needs information you don't have.", options: ["Say nothing and finish it tomorrow.", "Send an end-of-day update: what's done, what's blocked and what you need.", "Make up the missing details so it's done."], best: 1, feedback: "End-of-day updates build trust fast. Never invent information to look finished." },
  { situation: "A member emails asking for a refund. You don't know the refund policy.", options: ["Promise a full refund to be kind.", "Acknowledge the member, collect the details and pass it to the owner with the policy question.", "Ignore it, it's not your job."], best: 1, feedback: "Money decisions belong to the client. Your job is to collect the facts and keep the member informed." },
  { situation: "At the end of week one, the owner asks how it's going.", options: ["'Fine!'", "Share a short summary: what you set up, one improvement you suggest, and a question about next week's priorities.", "Ask for a raise."], best: 1, feedback: "A short weekly summary turns you from 'helper' into 'partner'. Keep it brief and useful." },
];

export const DICTIONARY: { term: string; meaning: string }[] = [
  { term: "VA (Virtual Assistant)", meaning: "Someone who supports a business remotely with admin, creative, technical or customer tasks." },
  { term: "Client", meaning: "The person or business you work for as a freelancer." },
  { term: "Niche", meaning: "The specific type of work or industry you focus on, like real estate support or Canva design." },
  { term: "Scope", meaning: "Exactly what work is included in an agreement. Anything outside it should be discussed first." },
  { term: "Scope creep", meaning: "When more and more tasks get added without changing the agreement, time or pay." },
  { term: "SOP", meaning: "Standard Operating Procedure: written steps for doing a task the same way every time." },
  { term: "Deliverable", meaning: "The finished thing you hand over, like a report, a design or an updated spreadsheet." },
  { term: "Retainer", meaning: "An agreement where a client pays for a set number of hours or tasks every month." },
  { term: "Hourly vs fixed price", meaning: "Hourly pays for time worked; fixed price pays a set amount for a defined result." },
  { term: "Invoice", meaning: "A bill you send to the client listing the work and the amount due." },
  { term: "EOD report", meaning: "End-of-day update: what you finished, what's next, and any questions." },
  { term: "KPI", meaning: "Key Performance Indicator: a number used to measure if work is going well, like response time." },
  { term: "CRM", meaning: "Customer Relationship Management tool, used to track contacts, leads and deals." },
  { term: "Lead", meaning: "A person or business that might become a customer." },
  { term: "Cold outreach", meaning: "Contacting someone who doesn't know you yet, like a first email to a possible client." },
  { term: "Discovery call", meaning: "A first call to understand a client's needs before agreeing to work." },
  { term: "Onboarding", meaning: "The first days with a new client: getting access, learning tools and agreeing how you'll work." },
  { term: "Time zone (EST, PST, AEST…)", meaning: "Clients may be many hours ahead or behind. Always confirm times with the zone written out." },
  { term: "Async", meaning: "Working without being online at the same time, using messages, docs and recordings." },
  { term: "Delegate access", meaning: "Permission to use an account (like email) without sharing the owner's password." },
  { term: "Password manager", meaning: "An app that stores and shares passwords safely, so they never go in chat." },
  { term: "2FA", meaning: "Two-factor authentication: a second check, like a code, when logging in." },
  { term: "OTP", meaning: "One-time PIN sent by text or app. Never share it with anyone, including 'employers'." },
  { term: "NDA", meaning: "Non-Disclosure Agreement: you promise to keep the client's information private." },
  { term: "Portfolio", meaning: "Examples of your work. Label practice projects honestly as practice." },
  { term: "Case study", meaning: "A short write-up of one project: the problem, what you did and what you delivered." },
  { term: "Test task", meaning: "A small sample job to check your skills. Ideally it is paid and limited in size." },
  { term: "Upwork / OnlineJobs.ph", meaning: "Examples of job platforms where clients post VA work. Read each platform's rules." },
  { term: "Brand kit", meaning: "A business's logo, colours and fonts, used so every design looks consistent." },
  { term: "Content calendar", meaning: "A plan of what will be posted, where and when." },
  { term: "Inbox zero", meaning: "A habit of sorting email so nothing important is left unread or unanswered." },
  { term: "Escalate", meaning: "Pass a problem to someone with more authority, like the client, instead of deciding it yourself." },
  { term: "Turnaround time", meaning: "How long you take to finish and return a task." },
  { term: "Revision round", meaning: "One set of changes requested by the client. Agree how many are included." },
  { term: "Upsell", meaning: "Offering an extra service. Only suggest what genuinely helps the client." },
  { term: "Automation", meaning: "Using tools to do repeated steps automatically, like sending a form reply." },
  { term: "QR Ph", meaning: "The Philippine standard QR code for payments, scanned by e-wallets and bank apps." },
  { term: "Data privacy", meaning: "Protecting personal information. Only use client data for the work and keep it secure." },
];

export interface PlanDay { day: number; task: string; track?: string }

/** The free 30-day beginner roadmap. Each task is about one hour. */
export const ROADMAP_30: PlanDay[] = [
  { day: 1, task: "Read 'What a Virtual Assistant actually does' and write 3 services you could see yourself offering.", track: "start-here-zero-to-va" },
  { day: 2, task: "Take the Niche Finder and pick one niche to focus on for 30 days." },
  { day: 3, task: "Set up a professional email and turn on 2FA.", track: "start-here-zero-to-va" },
  { day: 4, task: "Create a folder system in Google Drive for your practice work." },
  { day: 5, task: "Do the Skills Assessment and note your two biggest gaps." },
  { day: 6, task: "Open the first lesson of your niche path and finish its exercise." },
  { day: 7, task: "Rest or catch up. Write 3 things you learned this week." },
  { day: 8, task: "Practise writing: send yourself a client update using the Communication Studio." },
  { day: 9, task: "Learn task tracking: build a Trello board for a fictional client." },
  { day: 10, task: "Practise time zones: schedule 3 meetings across different zones." },
  { day: 11, task: "Start Mock Client Project #1." },
  { day: 12, task: "Continue Mock Client Project #1 and check it against the rubric." },
  { day: 13, task: "Write a short case study for Project #1 in the Portfolio Builder." },
  { day: 14, task: "Rest or catch up. Review your two skill gaps." },
  { day: 15, task: "Start Mock Client Project #2 in your niche." },
  { day: 16, task: "Finish Project #2 and add it to your portfolio, labelled as practice." },
  { day: 17, task: "Write your beginner resume: real experience only, plus training and practice projects.", track: "start-here-zero-to-va" },
  { day: 18, task: "Read the Job Safety Center and run 3 real job posts through the checker." },
  { day: 19, task: "Find 10 legitimate job posts and save them in the Application Tracker." },
  { day: 20, task: "Write one tailored application and get it checked against the lesson checklist." },
  { day: 21, task: "Rest or catch up. Update your portfolio links." },
  { day: 22, task: "Send 3 tailored applications and log them in the tracker." },
  { day: 23, task: "Practise 3 Interview Gym questions out loud." },
  { day: 24, task: "Do the Onboarding Simulator and note the habits you want to keep." },
  { day: 25, task: "Send 3 more applications. Follow up on any older than 5 days." },
  { day: 26, task: "Test your mic and practise a 2-minute introduction." },
  { day: 27, task: "Prepare 5 questions to ask a client in a discovery call." },
  { day: 28, task: "Send 3 more applications and follow-ups." },
  { day: 29, task: "Review your progress dashboard. What's working, what isn't?" },
  { day: 30, task: "Plan the next 30 days: keep applying, add one new skill, and start the First Client Sprint." },
];

export const SPRINT_14: { day: number; title: string; tasks: string[] }[] = [
  { day: 1, title: "Pick your offer", tasks: ["Choose one service and one type of client", "Write a one-sentence offer: I help [who] with [what]"] },
  { day: 2, title: "Proof check", tasks: ["Pick your 2 best practice projects", "Make sure each is labelled as practice"] },
  { day: 3, title: "Profile polish", tasks: ["Update your job-platform profile headline and summary", "Add your portfolio link"] },
  { day: 4, title: "Find 10 leads", tasks: ["Save 10 suitable job posts in the Application Tracker", "Run each through the safety checker"] },
  { day: 5, title: "First 3 applications", tasks: ["Send 3 tailored applications", "Log each one with a follow-up date"] },
  { day: 6, title: "Interview warm-up", tasks: ["Practise 'Tell me about yourself' out loud 3 times", "Test your mic and camera"] },
  { day: 7, title: "Review", tasks: ["Count applications sent and replies", "Improve your application message"] },
  { day: 8, title: "3 more applications", tasks: ["Send 3 tailored applications", "Follow up on day-5 applications if there is no reply"] },
  { day: 9, title: "Sample task ready", tasks: ["Prepare a short sample you can share if asked for a test", "Write how you would approach a typical first task"] },
  { day: 10, title: "Discovery questions", tasks: ["Write 5 questions to ask a client before agreeing", "Prepare your availability and time zone answer"] },
  { day: 11, title: "3 more applications", tasks: ["Send 3 tailored applications", "Update the tracker"] },
  { day: 12, title: "Mock interview", tasks: ["Do the scripted interview demo", "Practise 3 Interview Gym questions"] },
  { day: 13, title: "Follow-ups", tasks: ["Follow up on all applications older than 5 days", "Thank anyone who replied, even with a no"] },
  { day: 14, title: "Plan the next sprint", tasks: ["Write what worked and what to change", "Set targets for the next 14 days"] },
];
