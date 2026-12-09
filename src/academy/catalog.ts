import { EXTRA_TRACKS, EXTRA_TOOLKIT } from "./advancedCatalog";
import { START_HERE_TRACK } from "./zeroStart";
import { NEW_NICHE_TRACKS } from "./newNiches";
import { NICHE_STARTER_KITS } from "./starterKits";

export interface LessonSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface AcademyTool { name: string; purpose: string; access: string; }

export interface NicheStarterKit {
  tools: AcademyTool[];
  firstProject: string;
  portfolioProof: string;
  clientReadyChecklist: string[];
}

export interface AcademyLesson {
  id: string;
  title: string;
  minutes: number;
  goal: string;
  sections: LessonSection[];
  exercise: string;
  quiz: { question: string; options: string[]; answer: number; explanation: string };
  tools?: string[];
  setupSteps?: string[];
  deliverable?: string;
  qualityChecks?: string[];
  template?: { title: string; content: string };
}

export interface AcademyTrack {
  id: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate";
  minutes: number;
  summary: string;
  outcome: string;
  skills: string[];
  lessons: AcademyLesson[];
  starterKit?: NicheStarterKit;
}

const CORE_TRACKS: AcademyTrack[] = [
  {
    id: "va-foundations", title: "Virtual Assistant Foundations", category: "Core VA skills", level: "Beginner", minutes: 35,
    summary: "Build the habits clients notice first: reliable communication, organized work, clear handoffs, and professional boundaries.",
    outcome: "A client-ready onboarding checklist and daily update routine.", skills: ["Client onboarding", "Communication", "Task management", "SOPs"],
    lessons: [
      {
        id: "va-onboarding", title: "Start a client relationship well", minutes: 8, goal: "Turn a vague request into a clear agreement about outcomes, access, timing, and communication.",
        sections: [
          { heading: "Start with the outcome", body: "Before asking for logins or opening tools, clarify what success looks like. A request such as 'manage my inbox' could mean sorting messages, drafting replies, flagging urgent items, or handling a complete workflow. Confirm the expected result before you begin.", bullets: ["Ask what the client wants to be different when the task is complete.", "Confirm what you may decide independently and what needs approval.", "Agree on the first deliverable and its due date."] },
          { heading: "Set working agreements", body: "Document the practical rules in one place. This prevents avoidable misunderstandings, especially when the client works in another time zone.", bullets: ["Preferred channel and normal response window.", "Working hours, time zone, and urgent-contact method.", "File naming, folder locations, and access permissions.", "How changes in scope, deadlines, and priorities are approved."] },
          { heading: "Use least-privilege access", body: "Request only the access needed for the agreed task. Use client-approved password managers and individual accounts where available. Never ask a client to send passwords in an ordinary chat message." }
        ],
        exercise: "Write five onboarding questions for a client who wants help managing their calendar. Include priorities, access, time zone, approval rules, and what counts as urgent.",
        quiz: { question: "A client says, 'Just handle my inbox.' What is the best first step?", options: ["Start replying immediately to every message.", "Clarify the desired outcome, boundaries, priorities, and approval rules.", "Ask the client to send their password in chat."], answer: 1, explanation: "A short discovery step prevents mistakes and makes the scope measurable. Access should be granted securely and only at the level required." },
        template: { title: "New client kickoff questions", content: "CLIENT KICKOFF\n1. What outcome would make this task successful?\n2. Which tasks should I handle, draft, or escalate?\n3. What are the top priorities and what is urgent?\n4. What tools and access should I use?\n5. What are your working hours and time zone?\n6. Which communication channel should we use?\n7. How often would you like progress updates?\n8. Where should I document completed work and open questions?" }
      },
      {
        id: "va-daily-workflow", title: "Run a reliable daily workflow", minutes: 7, goal: "Keep work visible, prioritized, and easy for a client to review.",
        sections: [
          { heading: "Plan before you execute", body: "At the start of a work block, review deadlines, waiting items, and new requests. Choose the most important outcomes rather than simply working from the top of an inbox.", bullets: ["Mark each task as urgent, important, waiting, or scheduled.", "Break large requests into deliverable-sized actions.", "Confirm priority changes before abandoning committed deadlines."] },
          { heading: "Close the loop", body: "A task is not complete just because you did the work. Save the output in the agreed location, tell the client what changed, and identify anything that still needs a decision.", bullets: ["State what was completed.", "Link or name the deliverable.", "List blockers and the decision needed.", "Confirm the next action and owner."] }
        ],
        exercise: "Take three sample tasks and write a short end-of-day update that distinguishes completed work, work in progress, and items waiting on the client.",
        quiz: { question: "What makes a useful end-of-day update?", options: ["A long list of everything you clicked.", "Only saying 'Done for today.'", "Completed outcomes, links, blockers, and the next action."], answer: 2, explanation: "Clients need outcome visibility, not a play-by-play. A concise update makes progress and decisions clear." },
        template: { title: "Daily client update", content: "DAILY UPDATE — [DATE]\nCompleted\n• [Outcome] — [link/location]\nIn progress\n• [Task] — [current status and expected next step]\nWaiting on you\n• [Decision/access needed] — [needed by, if applicable]\nNext work block\n• [Top priority]\n• [Second priority]" }
      }
    ]
  },
  {
    id: "executive-assistant", title: "Executive Assistant Operations", category: "Admin & operations", level: "Intermediate", minutes: 32,
    summary: "Support a busy leader with thoughtful inbox triage, calendar protection, meeting preparation, and follow-through.",
    outcome: "A practical executive support workflow and meeting brief.", skills: ["Inbox triage", "Calendar management", "Meeting notes", "Follow-through"],
    lessons: [
      {
        id: "ea-inbox-calendar", title: "Triage inboxes and calendars", minutes: 8, goal: "Protect attention by sorting requests according to urgency, importance, and decision ownership.",
        sections: [
          { heading: "Create a decision system", body: "Do not treat every incoming message as equally important. Agree on categories with the executive: handle, draft for approval, delegate, schedule, archive, or escalate.", bullets: ["Escalate security, legal, financial, or reputationally sensitive items using the client's rules.", "Draft routine replies only within approved tone and authority.", "Keep a visible follow-up list for messages that need a response."] },
          { heading: "Build a calendar that works", body: "A good calendar reflects priorities, not just availability. Check time zones, travel buffers, meeting purpose, attendees, and preparation time before confirming a booking.", bullets: ["Use clear event titles and agendas.", "Add buffers around high-focus work and travel.", "Confirm location or meeting link and required materials.", "Flag conflicts instead of silently moving commitments."] }
        ],
        exercise: "Create a triage rule for five incoming messages: a routine meeting request, a client complaint, an invoice reminder, a press inquiry, and a calendar conflict.",
        quiz: { question: "A message involves a sensitive legal issue. What should an EA do?", options: ["Reply with their own interpretation.", "Escalate it through the executive's agreed process.", "Ignore it until the next weekly update."], answer: 1, explanation: "Sensitive matters should be escalated to the authorized decision-maker. An assistant should not make legal or financial decisions outside their role." },
        template: { title: "Inbox triage labels", content: "HANDLE — Routine task within approved authority\nDRAFT — Prepare a response for executive review\nDELEGATE — Route to the correct owner and track follow-up\nSCHEDULE — Convert an action into a calendar block\nWAITING — Needs a response from someone else\nESCALATE — Sensitive, urgent, high-impact, or outside agreed authority" }
      },
      {
        id: "ea-meetings", title: "Prepare meetings and capture decisions", minutes: 7, goal: "Make meetings easier to attend and easier to act on afterward.",
        sections: [
          { heading: "Prepare a concise brief", body: "A useful meeting brief gives the executive context at a glance: why the meeting exists, who is attending, what decisions are expected, and which documents matter.", bullets: ["Purpose and desired outcome.", "Attendees and their roles.", "Agenda and time allocation.", "Relevant links, prior decisions, and open questions."] },
          { heading: "Write action-focused notes", body: "Meeting notes should distinguish discussion from decisions. Record the owner and due date for each action. If an owner or date was not agreed, label it as unassigned rather than guessing.", bullets: ["Decision: what was agreed.", "Action: what needs to happen.", "Owner: who is responsible.", "Due date: when it is expected."] }
        ],
        exercise: "Turn a short meeting summary into three decisions and an action list with owners and dates. Use 'TBD' where the meeting did not assign one.",
        quiz: { question: "What is the most useful way to record an action item?", options: ["'Follow up soon.'", "A specific task, named owner, and agreed due date.", "A paragraph describing the whole discussion."], answer: 1, explanation: "Specific ownership and timing make follow-through measurable. Never invent an owner or deadline." },
        template: { title: "Meeting brief and action notes", content: "MEETING: [TITLE] | [DATE / TIME / TIME ZONE]\nPurpose: [Why this meeting is happening]\nDesired outcome: [Decision or result]\nAttendees: [Names and roles]\nAgenda: [Topics and time]\nPre-read: [Links]\n\nDECISIONS\n• [Decision]\n\nACTIONS\n• [Task] — Owner: [Name] — Due: [Date]\n• [Task] — Owner: [Name] — Due: [Date]\nOpen questions: [Items not yet resolved]" }
      }
    ]
  },
  {
    id: "customer-support", title: "Customer Support Specialist", category: "Customer experience", level: "Beginner", minutes: 49,
    summary: "Deliver clear, empathetic support while following policy, documenting cases, and escalating the right issues.",
    outcome: "A ticket-handling framework and reusable response patterns.", skills: ["Ticket triage", "Empathy", "Troubleshooting", "Escalation"],
    lessons: [
      {
        id: "support-ticket", title: "Triage and resolve support tickets", minutes: 8, goal: "Move a customer issue from first contact to a documented resolution.",
        sections: [
          { heading: "Understand before you answer", body: "Read the full thread and identify the customer's goal, the product or order involved, what they already tried, and the impact. Ask only for information needed to diagnose the issue. Never request passwords or full payment-card details.", bullets: ["Classify the issue: access, billing, product, delivery, or how-to.", "Check the approved knowledge base and current policy.", "Record the steps already attempted to avoid making the customer repeat themselves."] },
          { heading: "Use a dependable reply structure", body: "A strong reply acknowledges the issue, states what you understand, gives the next step, and sets an honest expectation. Do not promise a refund, delivery date, or technical fix unless the policy and system confirm it.", bullets: ["Acknowledge the impact without blaming the customer.", "Explain the next action in plain language.", "Ask one focused question if information is missing.", "Close with when and how the customer will hear back."] }
        ],
        exercise: "Draft a response to a customer whose order has not arrived. You do not yet have tracking data, so avoid promising a delivery date.",
        quiz: { question: "You cannot verify the delivery status yet. What should your reply do?", options: ["Promise it will arrive tomorrow.", "Acknowledge the issue, check the approved system, and explain when you will update them.", "Tell the customer to contact the courier without checking anything."], answer: 1, explanation: "Good support is empathetic and accurate. Set an update expectation you can actually meet." },
        template: { title: "Customer support reply", content: "Hi [Customer],\n\nThanks for letting us know. I understand that [briefly restate the issue and impact].\n\nI’m checking [specific item/system] so I can confirm the correct next step. I’ll update you by [realistic time or agreed service window].\n\nIf you can share [one necessary detail], I can move this forward faster. Please do not send passwords or full payment-card details.\n\nThank you,\n[Name / Support Team]" }
      },
      {
        id: "support-escalation", title: "De-escalate and escalate responsibly", minutes: 7, goal: "Respond calmly to frustration and know when a case needs a specialist or manager.",
        sections: [
          { heading: "Lower the temperature", body: "Do not mirror an angry tone. Acknowledge the customer's experience, avoid defensive language, and focus on what can be done next. Empathy does not mean accepting abuse or making promises outside policy.", bullets: ["Use the customer's name when appropriate.", "Reflect the specific problem, not a generic 'sorry for the inconvenience'.", "Offer the next step and a realistic update time."] },
          { heading: "Escalate with context", body: "Escalation should help the next person act immediately. Include the case ID, verified facts, actions already taken, customer impact, policy checked, and the decision needed. Follow the employer's process for threats, safety issues, fraud, privacy incidents, or legal concerns." }
        ],
        exercise: "Prepare an escalation note for a repeated billing error. Include only verified facts and the exact decision you need from the billing team.",
        quiz: { question: "What should an escalation note contain?", options: ["Only 'customer is angry'.", "Verified facts, actions tried, impact, and the decision needed.", "Your guess about who caused the issue."], answer: 1, explanation: "A concise evidence-based handoff reduces repeated work and prevents blame or speculation." },
        template: { title: "Escalation handoff", content: "CASE ID: [ID]\nIssue: [One-sentence summary]\nCustomer impact: [What is affected]\nVerified facts: [Dates, status, system findings]\nActions already taken: [Steps]\nPolicy / knowledge-base check: [Reference]\nCustomer expectation set: [What they were told]\nDecision needed from next team: [Specific request]\nPriority: [Per company policy]" }
      },
      {
        id: "support-tool-setup", title: "Set up a beginner ticket tracker", minutes: 8, goal: "Understand a ticket's journey and practise tracking issues before using a real helpdesk.",
        sections: [
          { heading: "What a ticket is", body: "A support ticket is a record of one customer issue or request. It helps a team see what happened, who owns the next action, and whether the customer has received an update. A real company may use Zendesk, Freshdesk, Help Scout, or another helpdesk. You do not need to buy one to learn the workflow. Start with a dummy spreadsheet or task board.", bullets: ["Ticket ID: a unique reference.", "Issue type: access, billing, order, product, or how-to.", "Priority: based on the company's approved rules.", "Status: new, in progress, waiting, escalated, or resolved.", "Next action and owner: what happens next and who is responsible."] },
          { heading: "Create your practice board", body: "Use fictional customer names and dummy order numbers. Never place real customer data into a personal practice account. Add one row per issue and keep the status current. If a ticket is waiting for a customer or another team, record exactly what is missing." }
        ],
        exercise: "Create a five-row dummy ticket tracker with Ticket ID, Issue, Priority, Status, Owner, Next Action, and Update Due. Include one waiting ticket and one escalated ticket.",
        quiz: { question: "You are learning support but do not have access to a real helpdesk. What should you do?", options: ["Buy a paid plan immediately.", "Practise the ticket workflow with dummy records in a spreadsheet or task board.", "Use real customer information from social media."], answer: 1, explanation: "A dummy tracker lets you learn the workflow without spending money or exposing private data." },
        tools: ["Google Sheets", "Trello (optional)", "Fictional customer and order data"],
        setupSteps: ["Create a blank Google Sheet.", "Add the ticket columns from the lesson.", "Enter five fictional issues.", "Set each status and next action.", "Filter the sheet to show Waiting and Escalated tickets."],
        deliverable: "A five-ticket dummy support tracker.",
        qualityChecks: ["All customer details are fictional.", "Every ticket has a next action.", "Waiting and escalated cases are easy to identify."]
      },
      {
        id: "support-reply-workflow", title: "Write a helpful reply using approved information", minutes: 9, goal: "Turn a customer issue into a clear response without guessing or making unauthorised promises.",
        sections: [
          { heading: "Check before you write", body: "Read the full conversation. Identify the issue, order or product, what the customer has already tried, and what information is missing. Check the approved knowledge base or policy. If you cannot verify the answer, say what you are checking and when you will update the customer.", bullets: ["Acknowledge the specific problem.", "Restate what you understand in plain language.", "Explain the next step you can actually take.", "Ask for one necessary detail if needed."] },
          { heading: "Keep the reply safe and clear", body: "Never ask for passwords, one-time codes, or full payment-card details. Do not promise a refund, replacement, or delivery date unless the approved system and policy confirm it. Use short paragraphs and check names, dates, and links before sending." }
        ],
        exercise: "Draft a reply to a fictional customer whose package is late. You can see the order number but have no tracking update. Acknowledge the issue, explain what you will check, and give a realistic update time.",
        quiz: { question: "What should you do if the policy does not explain whether a customer qualifies for a refund?", options: ["Promise the refund anyway.", "Escalate the case to an authorised person and tell the customer when you will update them.", "Tell the customer the refund is impossible."], answer: 1, explanation: "Refund decisions must follow the company's policy and authority rules." },
        tools: ["Approved knowledge base", "Dummy ticket tracker", "Google Docs for draft replies"],
        setupSteps: ["Read the full fictional ticket.", "Highlight verified facts and missing details.", "Check the approved policy or knowledge-base note.", "Draft a reply using acknowledge, explain, act, and update.", "Proofread and save it for review."],
        deliverable: "Two draft support replies with the facts and policy references used.",
        qualityChecks: ["The reply is empathetic and specific.", "No unverified promise appears.", "No password or full card data is requested.", "The next update is realistic."]
      },
      {
        id: "support-ticket-close", title: "Close tickets and report support quality", minutes: 8, goal: "Record the resolution clearly and understand basic support measures.",
        sections: [
          { heading: "Close the loop", body: "A ticket should not be marked resolved simply because you sent a reply. Follow the team's rule for resolution and confirmation. Record what happened, the action taken, the source or policy checked, and any follow-up required. If the customer still needs help, keep the ticket open or use the correct waiting status.", bullets: ["Record the verified resolution.", "Add the final customer update.", "Link the approved knowledge-base article if used.", "Set a follow-up reminder if the issue is not fully closed."] },
          { heading: "Understand simple support measures", body: "First response time measures how long it takes to send the first response. Resolution time measures how long it takes to resolve an issue under the team's definition. Customer satisfaction (CSAT) is feedback collected by the company. Do not manipulate these measures by closing tickets early or changing timestamps." }
        ],
        exercise: "Take your five dummy tickets. Mark which are resolved, waiting, and escalated. Write a short weekly summary with total tickets, resolved tickets, open tickets, and one improvement idea.",
        quiz: { question: "A customer has received a reply, but the issue is not fixed. Should the ticket be marked resolved?", options: ["Yes, because a reply was sent.", "No. Follow the team's status rules and keep the case open or waiting until the issue is resolved.", "Delete the ticket."], answer: 1, explanation: "A reply is not the same as a resolution. The status should reflect the actual case state." },
        tools: ["Google Sheets", "Approved helpdesk or dummy tracker", "Google Docs for weekly summary"],
        setupSteps: ["Review each dummy ticket.", "Check whether the issue is actually resolved.", "Update the status and final note.", "Count resolved and open tickets.", "Write one factual improvement recommendation."],
        deliverable: "A ticket closeout log and a short weekly support summary.",
        qualityChecks: ["Statuses match the actual issue state.", "The summary uses correct counts.", "No customer details are exposed.", "The improvement idea is based on observed practice data."]
      }
    ]
  },
  {
    id: "social-media", title: "Social Media Manager", category: "Marketing & content", level: "Intermediate", minutes: 36,
    summary: "Plan useful content, publish consistently, protect brand voice, and report performance beyond vanity metrics.",
    outcome: "A one-week content plan with a simple reporting scorecard.", skills: ["Content pillars", "Scheduling", "Community care", "Analytics"],
    lessons: [
      {
        id: "social-calendar", title: "Build a content calendar that has a purpose", minutes: 8, goal: "Connect every post to an audience need and a business objective.",
        sections: [
          { heading: "Start with audience and goal", body: "Before choosing formats, define who the content is for and what the business wants the audience to do. Awareness, education, trust, leads, and sales require different messages and calls to action.", bullets: ["Choose three to five content pillars.", "Give each post one primary objective.", "Use a realistic publishing frequency the team can maintain.", "Check platform, audience, accessibility, and brand requirements."] },
          { heading: "Make the calendar operational", body: "A calendar should show more than a caption and date. Track the owner, asset status, approval, platform, link, and results so a post can move from idea to published without confusion.", bullets: ["Idea → brief → draft → design → approval → scheduled → published.", "Keep source files and approved assets in a shared folder.", "Use alt text and captions where appropriate.", "Never publish unapproved claims, customer details, or copyrighted material without permission."] }
        ],
        exercise: "Plan five posts for a small service business: one educational, one behind-the-scenes, one testimonial with permission, one FAQ, and one offer. Give each a goal and CTA.",
        quiz: { question: "What should guide the choice of a content pillar?", options: ["Only what is trending today.", "Audience needs and the business objective.", "The number of hashtags competitors use."], answer: 1, explanation: "Trends can inspire a format, but a content strategy needs a clear audience and purpose." },
        template: { title: "Weekly content calendar", content: "DATE | PLATFORM | PILLAR | OBJECTIVE | FORMAT | HOOK | CTA | ASSET LINK | OWNER | APPROVAL STATUS\n[Mon] | [Platform] | [Education] | [Trust] | [Carousel] | [Hook] | [CTA] | [Link] | [Name] | [Pending]\n[Tue] | [Platform] | [Behind the scenes] | [Connection] | [Reel] | [Hook] | [CTA] | [Link] | [Name] | [Approved]" }
      },
      {
        id: "social-community", title: "Manage comments and report results", minutes: 8, goal: "Handle community interactions consistently and explain what the numbers mean.",
        sections: [
          { heading: "Use a moderation playbook", body: "Agree on what can be answered publicly, what should move to private support, what must be escalated, and what violates community rules. Apply the same standard consistently and keep records of serious incidents.", bullets: ["Answer routine questions with approved information.", "Move personal account or order details to a secure support channel.", "Escalate threats, scams, impersonation, or sensitive complaints.", "Do not delete criticism simply because it is negative; follow the brand's policy."] },
          { heading: "Report outcomes, not just activity", body: "Reach and likes can be useful, but explain how content supports the goal. Compare performance with the previous period and note what you will test next.", bullets: ["Reach and impressions for distribution.", "Saves, shares, and meaningful comments for usefulness.", "Clicks, enquiries, or conversions for action.", "One learning and one next experiment."] }
        ],
        exercise: "Write a short weekly report for a campaign with high reach but low link clicks. Suggest one test without claiming the campaign failed.",
        quiz: { question: "A post has high reach but very few clicks. What is the best report insight?", options: ["The audience is definitely not interested.", "Distribution was strong; test the message, CTA, and link path to improve action.", "Stop measuring reach."], answer: 1, explanation: "Interpret metrics in context. A useful report describes the signal and proposes a measurable next test." },
        template: { title: "Weekly social report", content: "PERIOD: [DATES]\nGoal: [Primary objective]\nTop result: [Metric + comparison]\nWhat worked: [Post / format / audience signal]\nWhat needs attention: [Metric + context]\nCommunity insights: [Common questions or feedback]\nNext test: [One change and the metric to watch]\nSupport needed: [Decision or asset]" }
      }
    ]
  },
  {
    id: "ecommerce", title: "E-commerce Operations VA", category: "Online business", level: "Beginner", minutes: 33,
    summary: "Support online stores with accurate product data, order workflows, customer updates, and careful exception handling.",
    outcome: "A product quality checklist and an order exception workflow.", skills: ["Product listings", "Order tracking", "Catalog QA", "Returns"],
    lessons: [
      {
        id: "ecom-listings", title: "Create accurate product listings", minutes: 8, goal: "Publish product information that is complete, consistent, and easy to scan.",
        sections: [
          { heading: "Build from approved source data", body: "Use the merchant's approved product sheet, supplier information, and brand guidelines. Do not invent materials, dimensions, compatibility, certifications, or benefits. If data conflicts, flag it for confirmation.", bullets: ["Product title and category.", "SKU or variant identifiers.", "Accurate features, dimensions, materials, and care information.", "Price, inventory, shipping, and return details from the store system.", "Image rights, alt text, and consistent file names."] },
          { heading: "Run a pre-publish check", body: "A listing can look polished and still be wrong. Compare each field against the source and preview the listing on mobile before publishing.", bullets: ["Check spelling, variant mapping, and image order.", "Confirm the correct product and variant are linked.", "Check mobile layout and broken links.", "Use the client's approval workflow for price or policy changes."] }
        ],
        exercise: "Review a sample listing and create a QA checklist for title, SKU, variants, images, specifications, price, inventory, and mobile display.",
        quiz: { question: "A supplier sheet has conflicting product dimensions. What should you do?", options: ["Choose the larger number to be safe.", "Publish without dimensions.", "Flag the conflict and request confirmation from the authorized owner."], answer: 2, explanation: "Product facts affect customer decisions. Never guess specifications or publish conflicting information as fact." },
        template: { title: "Product listing QA", content: "[ ] Product title matches approved naming\n[ ] Category and tags are correct\n[ ] SKU and variants match the source sheet\n[ ] Description uses approved facts only\n[ ] Dimensions / materials / compatibility verified\n[ ] Price and inventory confirmed in store system\n[ ] Images are approved, correctly ordered, and named\n[ ] Alt text is useful and accurate\n[ ] Shipping / returns details match current policy\n[ ] Mobile preview and links checked\n[ ] Approval recorded before publishing" }
      },
      {
        id: "ecom-orders", title: "Manage orders, returns, and exceptions", minutes: 7, goal: "Follow the store's workflow without making unauthorized promises or refunds.",
        sections: [
          { heading: "Work from the order record", body: "Check the order ID, payment state, fulfilment status, tracking events, customer messages, and current policy. Use the platform's record as the source of truth rather than relying on a screenshot alone.", bullets: ["New order: check payment and fulfilment queue.", "Delayed order: verify carrier status and agreed escalation window.", "Return request: check eligibility and policy.", "Damaged or missing item: collect required evidence through approved channels."] },
          { heading: "Know your authority", body: "A VA may gather information, prepare a response, and route a request. Refunds, cancellations, chargebacks, and policy exceptions should be performed only when explicitly authorized and permitted by the store's rules." }
        ],
        exercise: "Map a delayed-order case from first message to resolution. Include the system checks, customer update, and the point where you would escalate.",
        quiz: { question: "A customer requests a refund outside the stated policy. What is the safest response?", options: ["Issue the refund to keep the customer happy.", "Check the policy and route the exception to the authorized decision-maker.", "Tell the customer refunds are never possible."], answer: 1, explanation: "Follow policy and authority limits. Do not approve exceptions or make absolute statements without checking the current rules." },
        template: { title: "Order exception log", content: "ORDER ID: [ID]\nCustomer issue: [Short summary]\nOrder / payment status: [Verified status]\nFulfilment / tracking: [Verified status]\nPolicy checked: [Policy / section]\nActions taken: [Steps]\nCustomer updated: [Date / channel]\nEscalated to: [Owner]\nNext follow-up: [Date / action]\nResolution: [Outcome]" }
      }
    ]
  },
  {
    id: "real-estate", title: "Real Estate Virtual Assistant", category: "Industry specialisation", level: "Intermediate", minutes: 31,
    summary: "Organize property enquiries, CRM records, viewing coordination, and listing administration with careful attention to accuracy.",
    outcome: "A lead intake workflow and a viewing coordination checklist.", skills: ["Lead intake", "CRM hygiene", "Viewing coordination", "Listing admin"],
    lessons: [
      {
        id: "re-leads", title: "Qualify enquiries and maintain the CRM", minutes: 8, goal: "Capture the information the agent needs without making assumptions or giving unlicensed advice.",
        sections: [
          { heading: "Capture consistent information", body: "Use the brokerage's approved intake fields. Typical details include contact preference, property of interest, preferred location, budget range if voluntarily provided, timeline, and next step. Follow local rules and the client's policies for personal data and fair treatment.", bullets: ["Record the source and date of the enquiry.", "Use consistent lead stages.", "Log contact attempts and outcomes.", "Set a next-action date and owner."] },
          { heading: "Stay within the VA role", body: "A VA can organize information and coordinate communication, but should not represent themselves as an agent, negotiate, interpret contracts, promise property availability, or provide legal or financial advice unless appropriately licensed and authorized." }
        ],
        exercise: "Create a CRM record for a buyer enquiry. Separate what the prospect actually said from anything that still needs confirmation.",
        quiz: { question: "A prospect asks whether a property is legally suitable for their situation. What should you do?", options: ["Give your best guess.", "Refer the question to the licensed agent or appropriate professional.", "Promise the property is suitable if the listing is active."], answer: 1, explanation: "The VA's role is coordination and accurate recordkeeping, not licensed legal or property advice." },
        template: { title: "Buyer / renter enquiry intake", content: "DATE / TIME: [Date and time zone]\nLEAD SOURCE: [Portal / website / referral]\nNAME: [As provided]\nPREFERRED CONTACT: [Method / time]\nPROPERTY OF INTEREST: [Listing ID / address]\nAREA: [Preferred location]\nBUDGET RANGE: [If voluntarily provided]\nTIMELINE: [As stated]\nQUESTIONS FOR AGENT: [Unresolved items]\nNEXT ACTION: [Action] | OWNER: [Name] | DUE: [Date]" }
      },
      {
        id: "re-viewings", title: "Coordinate listings and property viewings", minutes: 7, goal: "Reduce missed details when preparing listing information and scheduling viewings.",
        sections: [
          { heading: "Verify before publishing", body: "Use the brokerage's approved listing source. Check the property identifier, address, price, status, viewing instructions, and image permissions. Availability can change quickly, so confirm it in the live system before responding.", bullets: ["Keep a change log for listing edits.", "Use only approved photos and descriptions.", "Flag missing or inconsistent property facts."] },
          { heading: "Confirm the viewing", body: "Coordinate the time, time zone, location, access instructions, attendees, and any required confirmation. Send reminders according to the agent's workflow and record cancellations or reschedules in the CRM." }
        ],
        exercise: "Write a viewing confirmation and a separate reschedule message. Do not imply the property is reserved unless the agent confirms it.",
        quiz: { question: "Before confirming a viewing, what should be checked?", options: ["Only the calendar slot.", "Current availability, agent approval, time zone, location, and access instructions.", "The last social media post about the property."], answer: 1, explanation: "A correct calendar entry depends on current listing and agent information, not an old post." },
        template: { title: "Viewing confirmation", content: "Subject: Viewing confirmation — [Property / Listing ID]\n\nHi [Name],\nYour viewing request is confirmed for [DATE] at [TIME + TIME ZONE], subject to the agent's latest confirmation.\nLocation: [Approved address / meeting point]\nAgent / contact: [Name and approved contact]\nPlease let us know if you need to reschedule.\n\nBest,\n[Team]" }
      }
    ]
  },
  {
    id: "lead-generation", title: "Lead Generation & Appointment Setting", category: "Sales support", level: "Intermediate", minutes: 34,
    summary: "Research relevant prospects, qualify fit, write respectful outreach, and book meetings with clean handoffs.",
    outcome: "A prospect research scorecard and a short outreach sequence.", skills: ["ICP research", "Prospecting", "CRM", "Appointment setting"],
    lessons: [
      {
        id: "lead-icp", title: "Define an ideal customer and research prospects", minutes: 8, goal: "Prioritize relevant prospects using evidence rather than collecting large, low-quality lists.",
        sections: [
          { heading: "Define fit before searching", body: "An ideal customer profile (ICP) describes the organizations most likely to benefit from the offer. Agree on industry, company size, location, use case, buying signals, and exclusions before researching.", bullets: ["Separate required criteria from nice-to-have signals.", "Use public, business-relevant information.", "Record the source and date checked.", "Do not infer sensitive personal traits or collect unnecessary personal data."] },
          { heading: "Score evidence, not assumptions", body: "A simple scorecard can help prioritize accounts. Use clear evidence such as a public service offering, hiring signal, or stated business need. Mark unknown information as unknown instead of filling gaps with guesses." }
        ],
        exercise: "Create five ICP criteria for a company selling appointment scheduling software to clinics. Add two exclusion rules and explain why each criterion matters.",
        quiz: { question: "You cannot verify a prospect's company size. How should you record it?", options: ["Estimate a number so the sheet looks complete.", "Mark it unknown and continue with verified information.", "Copy a number from an unrelated directory."], answer: 1, explanation: "Reliable prospecting depends on traceable evidence. Unknown is better than invented data." },
        template: { title: "Prospect research record", content: "COMPANY: [Name]\nWEBSITE: [Public business URL]\nINDUSTRY / SEGMENT: [Verified]\nLOCATION: [Business location]\nICP FIT: [Strong / Possible / Not a fit]\nEVIDENCE: [Public facts supporting the fit]\nPOTENTIAL NEED: [Evidence-based, not assumed]\nSOURCE + DATE: [URL / checked date]\nEXCLUSIONS / RISKS: [If any]\nNEXT ACTION: [Research / outreach / disqualify]" }
      },
      {
        id: "lead-outreach", title: "Write respectful outreach and qualify replies", minutes: 8, goal: "Start relevant conversations without spam, false personalization, or pressure.",
        sections: [
          { heading: "Make the message specific", body: "A useful first message shows why the recipient is relevant, states one clear value proposition, and asks for a small next step. Personalization must be based on something actually observed and should never pretend to know the recipient.", bullets: ["Use a clear, accurate subject line.", "Mention one verified business signal.", "Explain the potential relevance in one sentence.", "Offer an easy opt-out and follow applicable platform and email rules."] },
          { heading: "Qualify before booking", body: "When someone replies, capture their stated need, timing, authority, and preferred next step. Do not pressure a person into a meeting or book without confirming availability and consent." }
        ],
        exercise: "Write a 70-word outreach message using a verified public signal. Avoid fake familiarity, exaggerated results, and unsupported claims.",
        quiz: { question: "What is a good outreach personalization rule?", options: ["Invent a compliment to make the message feel personal.", "Reference one relevant, verifiable business detail and explain why it matters.", "Send the same message repeatedly until they reply."], answer: 1, explanation: "Relevant, verifiable context makes outreach useful and credible. Respect non-response and opt-out requests." },
        template: { title: "Short first-touch outreach", content: "Subject: Quick idea for [Company]\n\nHi [Name],\nI noticed [specific, verified business detail]. I work with [type of business] on [relevant operational outcome], and thought this may be useful as you [relevant context].\nWould a brief conversation next week be useful, or is there someone else I should contact?\n\nBest,\n[Your name]\n\nIf this is not relevant, let me know and I won't follow up." }
      }
    ]
  },
  {
    id: "project-coordination", title: "Project Coordination & Operations", category: "Admin & operations", level: "Intermediate", minutes: 32,
    summary: "Keep projects moving through clear task ownership, lightweight SOPs, status reporting, and early risk visibility.",
    outcome: "A repeatable task board structure and project status report.", skills: ["Task boards", "SOP writing", "Risk tracking", "Handoffs"],
    lessons: [
      {
        id: "project-board", title: "Build a task board people can trust", minutes: 7, goal: "Make ownership, priority, status, and blockers visible to the whole team.",
        sections: [
          { heading: "Use a small set of clear statuses", body: "A board should show where work stands without creating unnecessary administration. A practical flow is Backlog, Ready, In progress, Review, Blocked, and Done. Agree what each status means and who may move a task.", bullets: ["Every active task has one accountable owner.", "Each task has an outcome and acceptance criteria.", "Due dates are agreed, not guessed.", "Blocked tasks state the dependency and who can unblock them."] },
          { heading: "Keep work small enough to finish", body: "If a task cannot be described as a clear deliverable, break it down. Add links to source files and keep discussion in the task record when possible so decisions remain easy to find." }
        ],
        exercise: "Rewrite 'help with website launch' as five deliverable-based tasks with owners, acceptance criteria, and dependencies.",
        quiz: { question: "A task is blocked because the client has not approved a draft. What should the task show?", options: ["Done, because your part is finished.", "Blocked or waiting, with the approval needed and the person who can provide it.", "In progress forever."], answer: 1, explanation: "Visible blockers help the team make decisions and avoid hiding unfinished work." },
        template: { title: "Task definition", content: "TASK: [Action + deliverable]\nOUTCOME: [What will exist when complete]\nOWNER: [One accountable person]\nPRIORITY: [Agreed level]\nDUE DATE: [Agreed date]\nACCEPTANCE CHECK: [How we know it is done]\nDEPENDENCIES: [People / approvals / assets]\nSOURCE LINKS: [Files / brief]\nSTATUS: [Backlog / Ready / In progress / Review / Blocked / Done]" }
      },
      {
        id: "project-sop", title: "Write SOPs and report project health", minutes: 8, goal: "Turn repeatable work into a process that another trained person can follow.",
        sections: [
          { heading: "Write for the next person", body: "A standard operating procedure should explain when to use it, who owns it, what is needed, the steps, quality checks, and what to do when something goes wrong. Use screenshots only when permitted and keep sensitive information out of examples.", bullets: ["Purpose and trigger.", "Required tools and access.", "Numbered steps with expected results.", "Quality check and exception path.", "Owner, version, and last-reviewed date."] },
          { heading: "Report project health honestly", body: "A good status report separates completed outcomes, upcoming milestones, risks, and decisions needed. Use RAG status only with agreed definitions; do not mark something green just to make a report look positive." }
        ],
        exercise: "Draft a one-page SOP for a recurring weekly report. Include the owner, input sources, steps, quality check, and exception path.",
        quiz: { question: "Which detail makes an SOP safer to hand to another team member?", options: ["Only a screenshot of the final result.", "Clear steps, expected outcomes, quality checks, and an exception path.", "A list of tool names without instructions."], answer: 1, explanation: "A repeatable process needs context, steps, checks, and guidance for exceptions." },
        template: { title: "Weekly project status", content: "PROJECT: [Name] | WEEK OF: [Date]\nOVERALL STATUS: [Green / Amber / Red — use agreed definitions]\nCompleted outcomes\n• [Deliverable + evidence link]\nNext milestones\n• [Milestone] — Owner: [Name] — Due: [Date]\nRisks / blockers\n• [Risk] — Impact: [Impact] — Mitigation: [Action]\nDecision needed\n• [Decision] — From: [Owner] — Needed by: [Date]" }
      }
    ]
  },
  {
    id: "bookkeeping-support", title: "Bookkeeping Support Assistant", category: "Finance operations", level: "Intermediate", minutes: 30,
    summary: "Organize source documents, maintain clean records, and support invoice workflows without crossing into unauthorized accounting or tax advice.",
    outcome: "A document-control checklist and invoice follow-up process.", skills: ["Document control", "Expense records", "Invoice tracking", "Reconciliation support"],
    lessons: [
      {
        id: "bookkeeping-docs", title: "Organize financial documents accurately", minutes: 7, goal: "Create consistent records that make review and reconciliation easier for the authorized bookkeeper.",
        sections: [
          { heading: "Preserve the source", body: "Work from original receipts, invoices, statements, and approved accounting-system records. Do not alter source documents. If a transaction is unclear, flag it for review rather than assigning a tax treatment or account code based on a guess.", bullets: ["Use a consistent file naming convention.", "Record date, vendor, reference, and amount exactly as shown.", "Keep currency and tax fields distinct.", "Restrict access to approved people and storage locations."] },
          { heading: "Support, do not certify", body: "A VA can collect documents, enter data under instructions, identify missing information, and prepare reconciliation support. Final accounting judgments, tax classifications, financial statements, and filings belong to the appropriately qualified and authorized professional." }
        ],
        exercise: "Design a file naming convention for monthly receipts and list the fields you would capture before sending the folder to a bookkeeper.",
        quiz: { question: "A receipt is missing a clear business purpose. What should you do?", options: ["Invent a likely purpose.", "Flag it and request clarification from the client or bookkeeper.", "Delete it from the records."], answer: 1, explanation: "Accurate records require traceable source information. Missing context should be clarified, not invented." },
        template: { title: "Financial document checklist", content: "[ ] Source document is legible and complete\n[ ] Date captured exactly as shown\n[ ] Vendor / payee captured\n[ ] Reference or invoice number recorded\n[ ] Amount and currency checked\n[ ] Payment status verified from approved record\n[ ] Business purpose provided or flagged for clarification\n[ ] File stored in approved folder with standard name\n[ ] Access limited to authorized people\n[ ] Unclear items listed for bookkeeper review" }
      },
      {
        id: "bookkeeping-invoices", title: "Track invoices and prepare clean handoffs", minutes: 7, goal: "Monitor invoice status and communicate clearly without making unauthorized payment decisions.",
        sections: [
          { heading: "Maintain an invoice register", body: "Track invoice number, vendor or customer, issue date, due date, amount, currency, status, and source link. Confirm status in the approved accounting or banking system. A sent email alone does not prove payment was received.", bullets: ["Use consistent statuses such as Draft, Sent, Part-paid, Paid, Overdue, or Disputed.", "Record the source and last checked date.", "Flag duplicates, missing details, and disputed amounts."] },
          { heading: "Follow the approval chain", body: "Prepare reminders and organize supporting records, but do not change bank details, approve payments, or send funds unless the client has formally authorized that responsibility and the secure controls are in place. Treat unexpected bank-detail changes as a verification risk." }
        ],
        exercise: "Prepare a weekly invoice summary showing two paid invoices, one due soon, and one disputed invoice. Make the disputed item visible without changing its status.",
        quiz: { question: "A supplier emails new bank details and asks for urgent payment. What is the correct action?", options: ["Update the details immediately.", "Verify the change using the client's approved independent verification process and escalate it.", "Forward the email to another VA and assume it is fine."], answer: 1, explanation: "Payment-detail changes are a common fraud risk. Use an independent, approved verification channel before any change." },
        template: { title: "Invoice follow-up tracker", content: "INVOICE NO. | PARTY | ISSUE DATE | DUE DATE | AMOUNT / CURRENCY | STATUS | LAST VERIFIED | NEXT ACTION | OWNER\n[Number] | [Vendor / customer] | [Date] | [Date] | [Amount] | [Status] | [Date + source] | [Reminder / clarify / escalate] | [Name]\n\nExceptions: [Disputes, duplicate references, missing documents, or bank-detail changes]" }
      }
    ]
  },
  {
    id: "medical-admin", title: "Medical Virtual Assistant — Admin Basics", category: "Industry specialisation", level: "Intermediate", minutes: 31,
    summary: "Learn the administrative side of scheduling, patient communication, and records workflows with strict privacy and role boundaries.",
    outcome: "A privacy-first scheduling and message-routing checklist.", skills: ["Scheduling", "Patient communication", "Records workflow", "Escalation"],
    lessons: [
      {
        id: "medical-scheduling", title: "Coordinate appointments carefully", minutes: 7, goal: "Schedule accurately using the clinic's approved systems and escalation rules.",
        sections: [
          { heading: "Use approved systems only", body: "Patient information is sensitive. Use only the clinic's authorized scheduling, messaging, and record systems. Do not copy patient details into personal notes, public AI tools, personal email, or unapproved spreadsheets.", bullets: ["Verify identity using the clinic's process before discussing protected details.", "Confirm provider, appointment type, location, time zone, and preparation instructions from approved sources.", "Record cancellations and reschedules in the official system.", "Follow the clinic's rules for urgent symptoms or safety concerns."] },
          { heading: "Stay administrative", body: "A medical VA can route messages and follow approved scripts. Do not interpret symptoms, recommend treatment, change medication instructions, or provide clinical advice. Route clinical questions to qualified clinical staff." }
        ],
        exercise: "Create an appointment confirmation checklist that avoids including unnecessary personal health information in an ordinary email or SMS.",
        quiz: { question: "A patient asks whether a symptom is serious. What should an administrative VA do?", options: ["Offer a personal medical opinion.", "Use the clinic's approved urgent-routing process and refer the question to clinical staff.", "Tell them to wait until their next appointment."], answer: 1, explanation: "Clinical questions must be handled by qualified staff. Follow the clinic's approved escalation pathway." },
        template: { title: "Appointment coordination checklist", content: "[ ] Identity verified using clinic process\n[ ] Correct provider and appointment type selected\n[ ] Date, time, and time zone confirmed\n[ ] Location or approved telehealth link confirmed\n[ ] Approved preparation instructions sent\n[ ] Reminder preference followed\n[ ] Changes recorded in the official system\n[ ] Clinical questions routed to clinical staff\n[ ] No unnecessary patient details copied into unapproved tools" }
      },
      {
        id: "medical-messages", title: "Route patient messages and protect privacy", minutes: 7, goal: "Handle non-clinical messages consistently and recognize when to escalate.",
        sections: [
          { heading: "Classify and route", body: "Use the clinic's categories for scheduling, billing, records requests, prescription requests, clinical questions, and urgent concerns. Follow the exact workflow for each category and record the handoff in the approved system.", bullets: ["Do not disclose information until identity and authorization are checked.", "Use approved scripts and contact channels.", "Escalate urgent or ambiguous messages promptly.", "Document who received the handoff and when."] },
          { heading: "Minimize data exposure", body: "Share only the minimum information needed with authorized recipients. Follow the clinic's jurisdiction-specific privacy requirements, retention rules, and breach-reporting process. If information is sent to the wrong person or system, report it immediately using the clinic's incident procedure." }
        ],
        exercise: "For five message types—appointment change, records request, billing question, medication question, and urgent symptom—identify the correct administrative route from a hypothetical clinic policy.",
        quiz: { question: "You accidentally send a patient message to the wrong recipient. What should you do?", options: ["Delete your sent copy and say nothing.", "Report it immediately through the clinic's privacy incident process.", "Ask the recipient to ignore it and consider the matter closed."], answer: 1, explanation: "Potential privacy incidents must be reported through the organization's established process. Do not conceal or self-adjudicate the incident." },
        template: { title: "Patient message routing note", content: "MESSAGE CATEGORY: [Scheduling / Billing / Records / Clinical / Urgent]\nRECEIVED: [Date / time]\nIDENTITY CHECK: [Completed per clinic process / pending]\nSUMMARY: [Minimum necessary information]\nROUTED TO: [Authorized team / role]\nROUTED AT: [Date / time]\nFOLLOW-UP OWNER: [Role / name]\nSTATUS: [Open / handed off / closed]\nNOTE: Clinical advice is handled by qualified clinical staff." }
      }
    ]
  },
  {
    id: "content-email", title: "Content & Email Marketing Assistant", category: "Marketing & content", level: "Intermediate", minutes: 33,
    summary: "Turn briefs into useful content and carefully checked email campaigns, then learn from engagement and conversion data.",
    outcome: "A content brief and pre-send email QA checklist.", skills: ["Content briefs", "Copy editing", "Email QA", "Campaign metrics"],
    lessons: [
      {
        id: "content-brief", title: "Turn a brief into useful content", minutes: 8, goal: "Create content that serves a reader and meets a clear business objective.",
        sections: [
          { heading: "Clarify the brief", body: "Confirm the audience, problem, objective, key message, format, voice, evidence, call to action, and approval owner. Ask for source material when the brief contains claims that need proof.", bullets: ["One audience and one primary purpose.", "A clear message hierarchy.", "Approved facts, quotes, and links.", "Format, length, deadline, and reviewer."] },
          { heading: "Edit for usefulness", body: "A strong draft is specific, easy to scan, and accurate. Remove unsupported claims, jargon, repeated points, and generic filler. Make the CTA match what the audience can realistically do next." }
        ],
        exercise: "Write a short brief for a 500-word guide that helps a small business choose a scheduling tool. Include the audience, purpose, evidence needed, and CTA.",
        quiz: { question: "A draft contains a statistic but no source. What should you do?", options: ["Keep it because it sounds credible.", "Remove or flag it until the client supplies a reliable source.", "Invent a source name."], answer: 1, explanation: "Marketing content must not present unsupported claims as facts. Flag the evidence gap before publication." },
        template: { title: "Content brief", content: "WORKING TITLE: [Title]\nAUDIENCE: [Who this is for]\nREADER NEED: [Question or problem]\nBUSINESS OBJECTIVE: [Awareness / trust / lead / conversion]\nKEY MESSAGE: [One sentence]\nPROOF / SOURCES: [Approved links or data]\nFORMAT + LENGTH: [Format]\nTONE: [Brand voice]\nCTA: [One next action]\nDEADLINE / REVIEWER: [Date / owner]" }
      },
      {
        id: "email-campaign", title: "Prepare and quality-check an email campaign", minutes: 7, goal: "Reduce preventable errors before a campaign is sent.",
        sections: [
          { heading: "Check the message and audience", body: "Confirm the segment, suppression list, consent status, sender details, subject, preview text, links, and the campaign objective. Follow the client's email platform rules and applicable marketing requirements.", bullets: ["Test personalization fields with realistic sample records.", "Check desktop and mobile rendering.", "Verify every link and tracking parameter.", "Check unsubscribe and preference-management links."] },
          { heading: "Measure the right outcome", body: "Open rates can be affected by privacy features and should not be treated as the only success measure. Consider clicks, replies, conversions, unsubscribes, and revenue or qualified enquiries where the client can measure them reliably." }
        ],
        exercise: "Create a pre-send checklist for a newsletter with a registration CTA. Include links, mobile preview, audience, consent, and test-send checks.",
        quiz: { question: "Which metric is usually closer to the campaign's desired action than an open rate?", options: ["Number of emojis in the subject line.", "Verified clicks or completed registrations tied to the campaign goal.", "The sender's follower count."], answer: 1, explanation: "Measure the action the campaign was designed to create, using reliable tracking and the client's agreed definition." },
        template: { title: "Email campaign pre-send QA", content: "[ ] Audience segment and exclusions verified\n[ ] Consent and suppression rules checked\n[ ] Sender name and reply-to confirmed\n[ ] Subject line and preview text proofread\n[ ] Personalization fields tested\n[ ] Claims and links verified\n[ ] CTA destination works\n[ ] Mobile and desktop previews reviewed\n[ ] Unsubscribe / preferences links tested\n[ ] Test email approved by reviewer\n[ ] Send time and time zone confirmed\n[ ] Reporting goal and tracking verified" }
      }
    ]
  },
  {
    id: "automation-va", title: "AI & No-Code Automation VA", category: "Technology & systems", level: "Intermediate", minutes: 34,
    summary: "Map repetitive work, design safe no-code workflows, and test automations before they touch real client data.",
    outcome: "A workflow map and an automation testing checklist.", skills: ["Workflow mapping", "No-code tools", "AI-assisted workflows", "Quality testing"],
    lessons: [
      {
        id: "automation-map", title: "Find the right task to automate", minutes: 8, goal: "Choose repeatable, low-risk workflows and define the expected result before opening an automation tool.",
        sections: [
          { heading: "Map the process first", body: "Automation should improve a process that is already understood. Record the trigger, inputs, decisions, actions, outputs, owner, and exception path. If the process changes every time or depends on unclear judgment, simplify it before automating.", bullets: ["Choose a repetitive task with a clear start and finish.", "Document the current manual steps and pain points.", "Identify sensitive data and systems involved.", "Agree on success measures such as time saved or fewer missed handoffs."] },
          { heading: "Start with a safe pilot", body: "Use dummy data or a test workspace first. Keep a human approval step for external messages, payments, account changes, and other consequential actions. Confirm what happens when a trigger repeats, a field is empty, or a connected service is unavailable." }
        ],
        exercise: "Map a workflow that adds a website enquiry to a spreadsheet and alerts the assigned team member. Include a duplicate check and a failure notification.",
        quiz: { question: "What should happen before an automation sends real client messages?", options: ["Launch after the first successful test.", "Test with dummy data, verify edge cases, and keep approval controls for external actions.", "Remove error notifications."], answer: 1, explanation: "A happy-path test is not enough. Test duplicates, missing fields, failures, and approval rules before production use." },
        template: { title: "Automation workflow map", content: "WORKFLOW NAME: [Name]\nBUSINESS GOAL: [Outcome]\nTRIGGER: [What starts it]\nINPUTS: [Required fields / source]\nSTEPS: [Ordered actions]\nDECISIONS: [Rules / conditions]\nOUTPUT: [Expected result]\nHUMAN APPROVAL: [Where required]\nSENSITIVE DATA: [Approved handling]\nEXCEPTIONS: [Missing data / duplicate / service failure]\nOWNER: [Responsible person]\nSUCCESS MEASURE: [Metric]" }
      },
      {
        id: "automation-test", title: "Test, document, and monitor an automation", minutes: 8, goal: "Make workflows dependable, understandable, and easy to maintain.",
        sections: [
          { heading: "Test more than the happy path", body: "Run normal, missing-data, duplicate, invalid-format, permission, and service-failure tests. Confirm that the automation does not create duplicate records or send an unintended message when it retries.", bullets: ["Test with dummy records.", "Check field mapping and time zones.", "Confirm retry and failure behavior.", "Record the expected output for each test."] },
          { heading: "Leave a maintenance trail", body: "Document the purpose, connected accounts, owner, permissions, trigger, key steps, alert destination, and how to pause the workflow. Review the automation after changes to connected apps or client processes. Never store API keys or passwords in plain-text notes." }
        ],
        exercise: "Write three test cases for an enquiry-to-CRM automation: one normal, one missing an email address, and one duplicate enquiry.",
        quiz: { question: "A connected app changes a field name. What is the best response?", options: ["Assume the workflow still works.", "Pause or monitor the flow, update the mapping, and rerun the test cases.", "Delete the documentation."], answer: 1, explanation: "Connected tools change. Documented workflows and repeatable tests help catch broken mappings before they affect client operations." },
        template: { title: "Automation test checklist", content: "[ ] Normal test record succeeds\n[ ] Missing required field handled safely\n[ ] Duplicate event does not create duplicate output\n[ ] Invalid format is flagged\n[ ] Permissions are limited to required access\n[ ] External actions require approval where needed\n[ ] Retry behavior does not repeat harmful actions\n[ ] Failure alert reaches the right owner\n[ ] Output and time zone verified\n[ ] Pause / rollback steps documented\n[ ] Owner and review date recorded" }
      }
    ]
  },
  {
    id: "freelance-growth", title: "Freelance VA Business & Client Growth", category: "Freelance business", level: "Beginner", minutes: 36,
    summary: "Package your skills into a clear service offer, show credible proof, and build a respectful client outreach routine.",
    outcome: "A one-page service offer and a focused outreach plan.", skills: ["Service positioning", "Portfolio proof", "Proposals", "Client retention"],
    lessons: [
      {
        id: "freelance-offer", title: "Package your skills into a clear service", minutes: 8, goal: "Explain who you help, what you do, and what a client can expect without exaggerating experience.",
        sections: [
          { heading: "Sell an outcome, not a long skill list", body: "Clients need to understand the problem you solve. Choose one audience, a small set of services, and a clear deliverable. A focused offer is more concrete than saying you can do everything.", bullets: ["Define the type of client you can genuinely help.", "Describe the recurring problem you solve.", "List deliverables and what is outside scope.", "State the tools you have actually used and how you would learn new ones."] },
          { heading: "Build proof ethically", body: "Use real work samples you have permission to share. If a sample is self-created, label it as a concept or practice project. Never invent client names, results, testimonials, screenshots, or employment history. A clear process sample can still demonstrate skill." }
        ],
        exercise: "Write a two-sentence service offer for one VA niche. Add three deliverables, one boundary, and one genuine example or clearly labelled practice sample.",
        quiz: { question: "You created a sample project without a real client. How should it appear in your portfolio?", options: ["As paid client work.", "As a self-initiated concept or practice project.", "With a made-up company testimonial."], answer: 1, explanation: "Honest labels protect credibility. A well-made concept sample can demonstrate your process without pretending it was commissioned." },
        template: { title: "One-page VA service offer", content: "WHO I HELP: [Client type]\nTHE PROBLEM I SOLVE: [Specific problem]\nMY SERVICE: [Clear service name]\nDELIVERABLES: [Three to five tangible outputs]\nTOOLS I KNOW: [Tools genuinely used]\nWORKING PROCESS: [Brief → delivery → review]\nWHAT IS OUT OF SCOPE: [Boundaries]\nPROOF: [Real work sample or clearly labelled concept]\nNEXT STEP: [Discovery call / small paid trial]" }
      },
      {
        id: "freelance-outreach", title: "Find clients and retain good relationships", minutes: 8, goal: "Use targeted outreach, clear proposals, and reliable delivery to build sustainable client relationships.",
        sections: [
          { heading: "Make outreach relevant", body: "Choose a small group of businesses that fit your service. Reference one verified business detail, explain the practical value you can offer, and suggest a low-pressure next step. Track where you contacted them and respect platform rules and opt-outs.", bullets: ["Research fit before sending a message.", "Use a short, specific introduction.", "Link only to relevant proof of work.", "Follow up politely and stop when asked."] },
          { heading: "Protect the relationship after winning work", body: "Confirm scope, timeline, payment terms, access, review rounds, and communication expectations in writing. Deliver consistently, surface risks early, and ask for feedback at agreed milestones. Do not accept work that requires false claims or access outside safe controls." }
        ],
        exercise: "Build a five-prospect outreach list using public business information. Write a tailored first message for one prospect and a follow-up that adds value.",
        quiz: { question: "A prospect asks you to claim experience with a tool you have never used. What should you do?", options: ["Say yes and learn after being hired.", "Be transparent about your current level and explain how you would learn or demonstrate the skill.", "Add the tool to your resume anyway."], answer: 1, explanation: "Trust is part of the service. State your real experience and offer a practical way to validate your ability." },
        template: { title: "Client outreach mini-plan", content: "NICHE / SERVICE: [Your offer]\nIDEAL CLIENT: [Business type]\nPROSPECT: [Company + public URL]\nVERIFIED REASON FOR FIT: [Observation]\nRELEVANT PROOF: [Portfolio link / labelled sample]\nFIRST MESSAGE DATE: [Date]\nFOLLOW-UP DATE: [Date, if appropriate]\nRESPONSE: [Status]\nNEXT STEP: [Reply / call / proposal / close]\nOPT-OUT / DO-NOT-CONTACT: [Record if requested]" }
      }
    ]
  }
];

const CORE_TOOL_SETUP: Record<string, LessonSection> = {
  "va-foundations": { heading: "Set up your starter tools", body: "Start with a free Google account and open Gmail, Google Drive, Google Docs, and Google Sheets. Create a practice folder with 01_BRIEFS, 02_WORKING_FILES, 03_FINAL_OUTPUTS, and 04_HANDOFFS. Use Trello or Notion Free for a small task list with To do, Doing, Waiting for approval, and Done columns. Practise with fictional information first. Do not ask a client to send passwords in chat; use the client's approved access process.", bullets: ["Create a practice folder structure.", "Create a task board and one sample task.", "Write a short end-of-day update with a link to your practice file."] },
  "executive-assistant": { heading: "Set up your starter tools", body: "Practise with Google Calendar, Gmail, Google Docs, and Sheets. Create a separate practice calendar, add a sample meeting, include an agenda and a video-call link placeholder, and set a reminder. Learn how to show two time zones before scheduling across countries. Use dummy names and addresses. In a real client account, request only the permissions needed and never move or cancel an important meeting without approval.", bullets: ["Add a fictional meeting with agenda and time zone.", "Create a meeting brief in Google Docs.", "Practise spotting a calendar conflict before sending an invite."] },
  "customer-support": { heading: "Set up your starter tools", body: "Ask which ticketing system the client uses, such as Zendesk, Freshdesk, or a built-in store inbox. While learning, use a sample spreadsheet or a training/demo workspace. Create columns for ticket ID, issue type, priority, status, owner, next action, and update due. Find the approved knowledge-base article before drafting a reply. Never request a password or full payment-card details, and never promise refunds or delivery dates without policy and system confirmation.", bullets: ["Use dummy customer and order records.", "Draft a reply and save it for review.", "Mark cases that need a supervisor or specialist."] },
  "social-media": { heading: "Set up your starter tools", body: "Start with Canva Free for simple graphics and Meta Business Suite for a practice or client-authorised social account. Use Google Sheets to plan the post date, platform, content pillar, caption, asset link, call to action, owner, and approval status. Draft one post and one square graphic, then preview them on a phone-sized screen. Keep posts as drafts until the client approves the text, image rights, and claims. Do not ask for the client's personal password; request approved business access.", bullets: ["Build a one-week calendar in Sheets.", "Create one 1080 × 1080 practice graphic in Canva.", "Save the post as a draft and record the approval status."] },
  "ecommerce": { heading: "Set up your starter tools", body: "Learn the product fields in Google Sheets first. If the client uses Shopify, WooCommerce, or a marketplace seller portal, practise only in a demo or staging store until you receive individual authorised access. Make a dummy product row with SKU, title, category, variants, approved features, images, price, inventory, and missing information. Prepare a draft listing and compare every field with the source sheet. Do not publish or change price and inventory without approval.", bullets: ["Create a fictional product catalogue.", "Check SKU and variant mapping.", "Flag missing facts instead of guessing."] },
  "real-estate": { heading: "Set up your starter tools", body: "Begin with Google Sheets or the CRM the real-estate team already uses. Practise with fictional leads and fields such as enquiry date, property interest, preferred contact method, follow-up date, and status. Use Google Calendar for viewing appointments and Drive for approved listing documents. MLS or other restricted listing systems require the correct individual permission. Do not give legal, lending, valuation, or property-condition advice; route those questions to the licensed professional.", bullets: ["Create a dummy lead tracker.", "Draft a viewing confirmation with date and time zone.", "Mark any legal or property-specific question for the agent."] },
  "lead-generation": { heading: "Set up your starter tools", body: "Use Google Search, official company websites, Google Sheets, and the client's approved CRM. Create a prospect sheet with company, role, public business source URL, reason for fit, date checked, contact status, and opt-out status. Verify each company from its own website or another reliable public source. Do not scrape private profiles, guess personal emails, or send bulk messages. Follow the client's approved sourcing, privacy, and platform rules before outreach.", bullets: ["Start with five relevant companies, not hundreds of random names.", "Record a source URL for each fact.", "Prepare a tailored draft and wait for approval before sending."] },
  "project-coordination": { heading: "Set up your starter tools", body: "Choose the project board the team already uses, such as Trello, Asana, or Notion. For practice, create columns for Backlog, Ready, In progress, Blocked, Review, and Done. Every task should have one clear outcome, one owner, a due date, and a link to the working file. Use Google Drive for documents and the team's approved chat for updates. Do not assign work or change deadlines on behalf of someone else unless the project lead has agreed.", bullets: ["Create three fictional tasks with clear definitions of done.", "Add an owner, due date, and blocker status.", "Write a short weekly status report."] },
  "bookkeeping-support": { heading: "Set up your starter tools", body: "Begin with a spreadsheet and sample transactions before using accounting software such as QuickBooks or Xero. Practise organising fictional receipts, invoice numbers, dates, vendor names, amounts, and document links. If a client uses live accounting software, request individual access and follow their approval process. A VA may organise documents and prepare records, but must not invent transactions, move money, approve payments, or give tax/accounting advice outside their qualifications.", bullets: ["Use dummy invoices and receipts only.", "Check that each record links to its source document.", "Flag unclear amounts or missing approvals for the bookkeeper."] },
  "medical-admin": { heading: "Set up your starter tools", body: "Medical admin work must use the clinic's approved scheduling or patient-management system and its privacy rules. Learn first with fictional patient records and a sample appointment calendar; never practise with real patient details. Confirm the clinic's identity-check process, approved communication templates, and escalation contact before handling requests. A VA may route messages and schedule within instructions, but must not interpret symptoms, recommend treatment, or give clinical advice.", bullets: ["Use fictional patient names and appointment details.", "Practise confirming date, time, provider, and location.", "Escalate clinical, urgent, or sensitive questions to clinic staff."] },
  "content-email": { heading: "Set up your starter tools", body: "Use Google Docs to draft copy, Canva Free for simple graphics, and the client's approved email platform such as Mailchimp or another system. Practise with a test audience and your own email address. Check subject line, preview text, mobile layout, spelling, links, image alt text, and unsubscribe footer. Import only contacts with the right permission and never send a campaign before the client approves the audience, content, and send time.", bullets: ["Draft one short email in Docs.", "Build a test campaign and send it to yourself.", "Check every link and the mobile preview before approval."] },
  "automation-va": { heading: "Set up your starter tools", body: "Start by drawing the workflow on paper or in Google Docs: trigger, input, action, expected result, and exception. Then practise with a free or trial workspace in Make, Zapier, or Power Automate using dummy data. Build one low-risk flow, such as copying a form response into a test spreadsheet. Test missing fields, duplicate triggers, and failure alerts. Never connect a live payment, medical, payroll, or sensitive client system until the owner approves the design and rollback plan.", bullets: ["Map the process before opening the automation tool.", "Test with dummy data and at least one failure case.", "Document how to pause or undo the automation."] },
  "freelance-growth": { heading: "Set up your starter tools", body: "Create your first service offer in Google Docs, track practice tasks and applications in Sheets, and make a simple portfolio cover in Canva Free. Use Trello or Notion to plan weekly learning and outreach. Choose one niche and create one clearly labelled practice sample before applying. When searching for work, use reputable job boards or professional networks, read the full job post, verify the employer, and never pay an upfront fee to get hired. Do not promise guaranteed results or claim client history you cannot prove.", bullets: ["Write one clear service offer with three deliverables.", "Build one practice sample and label it honestly.", "Track applications and respectful follow-ups in Sheets."] },
};

for (const track of CORE_TRACKS) {
  const setup = CORE_TOOL_SETUP[track.id];
  if (setup && track.lessons[0]) track.lessons[0].sections.splice(1, 0, setup);
}

export const TRACKS: AcademyTrack[] = [START_HERE_TRACK, ...CORE_TRACKS, ...EXTRA_TRACKS, ...NEW_NICHE_TRACKS].map((track) => ({
  ...track,
  starterKit: track.starterKit ?? NICHE_STARTER_KITS[track.id],
}));

export interface ToolkitItem {
  id: string;
  category: string;
  title: string;
  description: string;
  content: string;
}

const CORE_TOOLKIT: ToolkitItem[] = [
  { id: "client-kickoff", category: "Client management", title: "Client kickoff checklist", description: "Clarify scope, access, communication, and success criteria before work begins.", content: "CLIENT KICKOFF CHECKLIST\n[ ] Desired outcome and definition of done\n[ ] Scope: handle / draft / approve / escalate\n[ ] Priority rules and urgent issues\n[ ] Tools and least-privilege access\n[ ] Communication channel and response window\n[ ] Working hours and time zone\n[ ] File locations and naming rules\n[ ] First deliverable and due date\n[ ] Progress update cadence\n[ ] Change-request process" },
  { id: "daily-update", category: "Client management", title: "Daily progress update", description: "A concise update clients can scan in under a minute.", content: "DAILY UPDATE — [DATE]\nCompleted\n• [Outcome] — [link]\nIn progress\n• [Task] — [status / next step]\nWaiting on you\n• [Decision or access needed]\nNext work block\n• [Priority 1]\n• [Priority 2]" },
  { id: "sop", category: "Operations", title: "Standard operating procedure", description: "Document a repeatable process so another trained person can follow it.", content: "SOP TITLE: [Name]\nPURPOSE: [Why this process exists]\nTRIGGER: [When to use it]\nOWNER: [Role]\nTOOLS / ACCESS: [Approved tools]\nINPUTS: [What is needed]\nSTEPS\n1. [Action] → Expected result: [Result]\n2. [Action] → Expected result: [Result]\n3. [Action] → Expected result: [Result]\nQUALITY CHECK: [How to verify]\nEXCEPTIONS: [When and where to escalate]\nVERSION / REVIEW DATE: [Details]" },
  { id: "support-reply", category: "Customer support", title: "Customer support response", description: "Acknowledge, clarify, act, and set a realistic update expectation.", content: "Hi [Customer],\n\nThanks for reaching out. I understand [specific issue].\n\nI’m checking [specific item] so I can confirm the right next step. I’ll update you by [realistic time].\n\nCould you share [one necessary detail]? Please do not send passwords or full payment-card details.\n\nThank you,\n[Name]" },
  { id: "tool-social-calendar", category: "Social media", title: "Weekly content calendar", description: "Plan content by goal, pillar, format, approval, and result.", content: "DATE | PLATFORM | PILLAR | OBJECTIVE | FORMAT | HOOK | CTA | ASSET LINK | OWNER | STATUS\n[Date] | [Platform] | [Pillar] | [Goal] | [Format] | [Hook] | [CTA] | [Link] | [Owner] | [Draft / Review / Approved / Scheduled / Published]" },
  { id: "prospect-record", category: "Lead generation", title: "Prospect research record", description: "Keep prospecting evidence-based and traceable.", content: "COMPANY: [Name]\nWEBSITE: [Public business URL]\nICP FIT: [Strong / Possible / Not a fit]\nVERIFIED EVIDENCE: [Facts]\nPOTENTIAL NEED: [Evidence-based observation]\nSOURCE + DATE: [URL / date]\nEXCLUSIONS / RISKS: [If any]\nNEXT ACTION: [Research / outreach / disqualify]" },
  { id: "meeting-notes", category: "Executive assistant", title: "Meeting notes and actions", description: "Separate decisions from discussion and give every action an owner.", content: "MEETING: [Title] | [Date / time zone]\nPURPOSE: [Outcome]\nATTENDEES: [Names]\nDECISIONS\n• [Decision]\nACTIONS\n• [Task] — Owner: [Name] — Due: [Date]\nOPEN QUESTIONS\n• [Question] — Owner: [Name / TBD]" },
  { id: "order-exception", category: "E-commerce", title: "Order exception log", description: "Record verified facts, customer updates, and escalation ownership.", content: "ORDER ID: [ID]\nISSUE: [Summary]\nPAYMENT / FULFILMENT STATUS: [Verified]\nPOLICY CHECKED: [Reference]\nACTIONS TAKEN: [Steps]\nCUSTOMER UPDATED: [Date / channel]\nESCALATED TO: [Owner]\nNEXT FOLLOW-UP: [Date / action]\nRESOLUTION: [Outcome]" },
  { id: "weekly-report", category: "Operations", title: "Weekly project report", description: "Show outcomes, milestones, blockers, and decisions needed.", content: "PROJECT: [Name] | WEEK: [Dates]\nSTATUS: [Green / Amber / Red — agreed definition]\nCOMPLETED\n• [Outcome + evidence]\nUP NEXT\n• [Milestone] — Owner: [Name] — Due: [Date]\nRISKS / BLOCKERS\n• [Risk] — Impact: [Impact] — Mitigation: [Action]\nDECISION NEEDED\n• [Decision] — From: [Owner] — By: [Date]" },
  { id: "email-qa", category: "Marketing", title: "Email campaign QA", description: "A pre-send checklist for accuracy, consent, links, and rendering.", content: "[ ] Audience and exclusions verified\n[ ] Consent / suppression rules checked\n[ ] Sender and reply-to confirmed\n[ ] Subject and preview proofread\n[ ] Personalization fields tested\n[ ] Claims and links verified\n[ ] CTA destination works\n[ ] Mobile and desktop previews checked\n[ ] Unsubscribe / preference links tested\n[ ] Test email approved\n[ ] Send time and time zone confirmed\n[ ] Tracking and reporting goal verified" },
  { id: "service-offer", category: "Freelance business", title: "VA service offer one-pager", description: "Position one focused service with clear deliverables and honest proof.", content: "WHO I HELP: [Client type]\nPROBLEM I SOLVE: [Specific problem]\nSERVICE: [Service name]\nDELIVERABLES: [Outputs]\nTOOLS I KNOW: [Genuine experience]\nPROCESS: [Brief → work → review]\nOUT OF SCOPE: [Boundaries]\nPROOF: [Real sample or labelled concept]\nNEXT STEP: [Discovery call / paid trial]" },
  { id: "automation-map-tool", category: "Automation", title: "Automation workflow map", description: "Define triggers, steps, approvals, exceptions, and success measures before building.", content: "WORKFLOW: [Name]\nGOAL: [Outcome]\nTRIGGER: [Start event]\nINPUTS: [Required data]\nSTEPS: [Ordered actions]\nDECISIONS: [Conditions]\nOUTPUT: [Expected result]\nHUMAN APPROVAL: [Where needed]\nSENSITIVE DATA: [Approved handling]\nEXCEPTIONS: [Missing data / duplicate / failure]\nOWNER: [Person]\nSUCCESS MEASURE: [Metric]" }
];

const BEGINNER_TOOLKIT: ToolkitItem[] = [
  { id: "va-beginner-glossary", category: "Start here", title: "VA beginner dictionary", description: "Plain-language definitions of common terms you will see in VA job posts and client conversations.", content: `VA — Virtual Assistant: a remote worker who completes agreed support tasks.
NICHE — The type of service or work you focus on first.
DELIVERABLE — The finished item the client expects, such as a report, design, or tracker.
SCOPE — What work is included, excluded, and needs approval.
SOP — Standard Operating Procedure: written steps for repeating a task.
CRM — Customer Relationship Management tool: a system for tracking leads or customers.
LEAD / PROSPECT — A possible customer or business that may need a service.
ONBOARDING — The steps that help a new client or customer get started.
HANDOFF — A clear note that gives the next person the file, status, open items, and next action.
ESCALATION — Sending an issue to an authorised person because it is outside your role or authority.
TIME ZONE — The local time standard used by a person or place. Always confirm it for meetings.
KPI — Key Performance Indicator: a measure agreed to show progress or results.
CTA — Call to Action: the next step a message asks the reader to take.
CSAT — Customer Satisfaction score or feedback collected by a business.
REVISION — A requested change to work already prepared. Confirm the exact change and scope.` },
  { id: "va-first-week-setup", category: "Start here", title: "Your first-week VA setup checklist", description: "A practical order for getting ready without buying unnecessary software.", content: `DAY 1 — Choose one niche and read its beginner path.
DAY 2 — Set up a professional email and turn on two-step verification.
DAY 3 — Create your VA Practice Drive folder and learn Docs / Sheets basics.
DAY 4 — Set up one task board and practise time-zone-aware scheduling.
DAY 5 — Complete one niche-specific practice task with dummy data.
DAY 6 — Save the output and write an honest portfolio case study.
DAY 7 — Review your work, prepare a beginner resume draft, and practise a short introduction.

Do not pay for premium tools just to complete this checklist. Check free-plan limits and use client-approved accounts for real work.` },
  { id: "first-client-interview-sheet", category: "Career readiness", title: "First client interview cheat sheet", description: "Prepare your introduction, proof, questions, availability, and call setup before meeting a potential client.", content: `MY 45-SECOND INTRODUCTION: [Who I am + service I am learning + honest proof]
RELEVANT SAMPLE: [Link + label as practice if self-created]
EXAMPLE 1: [Situation / Task / Action / Result]
EXAMPLE 2: [Situation / Task / Action / Result]
TOOLS I CAN DEMONSTRATE: [Only tools I have used]
MY AVAILABILITY: [Days / hours / time zone]
QUESTIONS FOR THE CLIENT:
1. What is the first priority you need help with?
2. What does a completed task look like?
3. Which tools and SOPs should I follow?
4. What needs your approval before I act?
5. How should I report progress and blockers?
CALL CHECK: [Mic / internet / meeting link / quiet place]
RED FLAGS: [Upfront fee / OTP request / money transfer / unknown remote-access app]
NEXT STEP: [Agreed action and date]` }
];

export const TOOLKIT: ToolkitItem[] = [...CORE_TOOLKIT, ...EXTRA_TOOLKIT, ...BEGINNER_TOOLKIT];

