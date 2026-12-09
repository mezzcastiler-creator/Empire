import type { AcademyTrack } from "./catalog";

const track = (input: AcademyTrack): AcademyTrack => input;

export const NEW_NICHE_TRACKS: AcademyTrack[] = [
  track({
    id: "event-webinar-operations", title: "Event & Webinar Operations VA", category: "Event operations", level: "Beginner", minutes: 32,
    summary: "Learn to prepare an online event, organise speakers and run-of-show details, support attendees, and close out the event professionally.",
    outcome: "A webinar run sheet, speaker checklist, attendee support workflow, and post-event handoff.", skills: ["Run-of-show planning", "Speaker coordination", "Attendee support", "Event QA"],
    lessons: [
      { id: "event-webinar-brief", title: "Build an event brief and run sheet", minutes: 10, goal: "Turn a broad event idea into a clear schedule with owners, timings, links, and approval points.",
        sections: [
          { heading: "Collect the event details first", body: "Before creating invitations or scheduling reminders, confirm the event goal, audience, date, time zone, platform, speakers, session length, registration process, accessibility needs, and who approves each item. A VA coordinates the agreed plan; the event owner makes the final decisions.", bullets: ["Confirm the event date and time zone.", "Collect the approved title, description, speaker names, and biographies.", "Confirm who owns registration, moderation, slides, and technical support.", "Record the attendee support contact and escalation route."] },
          { heading: "Create the run sheet", body: "A run sheet is a minute-by-minute guide for the event team. Include the time, activity, person responsible, required asset, and backup action. Add a rehearsal and a technical check before the event. Keep the final approved version easy for the team to find." }
        ],
        exercise: "Create a run sheet for a fictional 45-minute webinar. Include welcome, speaker introduction, two presentations, Q&A, closing, owners, and a 15-minute technical rehearsal.",
        quiz: { question: "A speaker's session time is unclear. What should you do?", options: ["Choose a time and send the invitation.", "Confirm the approved time and time zone with the event owner before publishing the schedule.", "Remove the speaker from the event."], answer: 1, explanation: "Event details must be confirmed before they are sent to attendees." },
        tools: ["Google Docs", "Google Sheets", "Google Calendar", "Zoom or the client's webinar platform"],
        setupSteps: ["Create an event folder.", "Collect approved event details.", "Build the run sheet with time, activity, owner, and asset.", "Add rehearsal and backup steps.", "Send the draft to the event owner for approval."],
        deliverable: "A fictional webinar brief and run sheet.",
        qualityChecks: ["Every time has a time zone.", "Each task has an owner.", "Speaker names and titles are verified.", "The run sheet is marked draft until approved."]
      },
      { id: "event-webinar-live", title: "Support the live event and close out", minutes: 12, goal: "Follow the event checklist, route attendee questions, and prepare a post-event handoff.",
        sections: [
          { heading: "Before the room opens", body: "Check the meeting link, host permissions, speaker access, slides, captions if provided, recording setting, and attendee instructions. Follow the client's privacy and recording policy. Do not record or share an event unless the owner has approved it and participants have been properly informed.", bullets: ["Join early and check audio and screen sharing.", "Confirm the host and co-host roles.", "Keep the run sheet and emergency contact available.", "Use the agreed process for late arrivals and technical issues."] },
          { heading: "During and after the event", body: "Route questions to the correct speaker or moderator. Do not promise follow-up materials or certificates unless approved. After the event, record attendance using the approved system, list issues, organise approved recordings and slides, and send a concise handoff to the owner." }
        ],
        exercise: "Write a live-event support checklist and a post-event handoff for a fictional webinar with one speaker delay and three unanswered attendee questions.",
        quiz: { question: "A participant asks for a recording, but the event owner has not approved sharing it. What should you do?", options: ["Send the recording link anyway.", "Explain that you will confirm the sharing policy with the event owner before sending anything.", "Upload it publicly."], answer: 1, explanation: "Recordings may contain private information and must follow the owner's approval and privacy process." },
        tools: ["Client-approved webinar platform", "Google Sheets", "Google Drive", "Approved email template"],
        setupSteps: ["Review the final approved run sheet.", "Test host controls, audio, slides, and links.", "Record questions and incidents during the event.", "Follow the escalation route for technical issues.", "Prepare the post-event handoff and wait for approval before sharing assets."],
        deliverable: "A live-event checklist and post-event report using fictional details.",
        qualityChecks: ["No recording is shared without approval.", "Attendee details stay in approved systems.", "Open questions have an owner and next action.", "The report separates facts from assumptions."]
      }
    ]
  }),
  track({
    id: "customer-success-onboarding", title: "Customer Success & Client Onboarding VA", category: "Client operations", level: "Beginner", minutes: 32,
    summary: "Support a new client's first weeks with welcome steps, kickoff preparation, task tracking, and clear progress updates.",
    outcome: "A client onboarding checklist, kickoff agenda, and first-30-day tracker.", skills: ["Onboarding coordination", "Client communication", "Milestone tracking", "Handoffs"],
    lessons: [
      { id: "cs-onboarding-map", title: "Map the client onboarding journey", minutes: 10, goal: "Understand what a new client needs to get started and turn it into a clear checklist.",
        sections: [
          { heading: "Start with the first outcome", body: "Onboarding is the process of helping a new customer or client get started. Confirm what they purchased or agreed to receive, what information they need, what access is required, who supports them, and what the first successful milestone looks like. Do not promise outcomes or change account settings without permission.", bullets: ["Welcome message and key contact details.", "Approved account setup or access instructions.", "First-use steps and training resources.", "Support channel and response expectations.", "First milestone and follow-up date."] },
          { heading: "Make the journey visible", body: "Use a tracker with one row per onboarding action. Include status, owner, due date, blocker, and next step. Keep customer information in the client's approved CRM or platform. For practice, use fictional names and dummy accounts." }
        ],
        exercise: "Create an onboarding checklist for a fictional client who has purchased a monthly social media support package. Include welcome, access, brand assets, kickoff, first content approval, and a seven-day check-in.",
        quiz: { question: "A new client has not provided the brand assets needed for the first task. What should you do?", options: ["Create content using guessed brand colours and logos.", "Mark the item as waiting, ask for the approved assets, and update the next milestone.", "Tell the client the project is complete."], answer: 1, explanation: "A visible blocker and a clear request prevent unapproved work and missed expectations." },
        tools: ["Google Sheets", "Google Docs", "Gmail", "Client-approved CRM"],
        setupSteps: ["List the steps a new client must complete.", "Add owner, due date, and status for each step.", "Mark which steps require client approval.", "Add a first milestone and follow-up date.", "Use dummy details for the practice version."],
        deliverable: "A client onboarding checklist and tracker with dummy data.",
        qualityChecks: ["Every step has an owner or responsible party.", "Access is requested through approved channels.", "Blockers and next actions are visible.", "Practice records use fictional data."]
      },
      { id: "cs-success-checkin", title: "Run a helpful check-in and report progress", minutes: 12, goal: "Prepare clear progress updates and identify when a customer needs help from the account owner.",
        sections: [
          { heading: "Ask useful check-in questions", body: "A check-in should help the customer make progress, not pressure them. Ask whether they completed the first step, what is unclear, whether the agreed setup is working, and what support they need next. Record only information that belongs in the approved customer system.", bullets: ["What were you hoping to complete this week?", "Were you able to access the agreed resources?", "Is anything blocking the next step?", "What would make the next step easier?"] },
          { heading: "Escalate concerns responsibly", body: "If the customer reports a billing issue, cancellation request, security concern, complaint, or a promise that does not match the agreement, route it to the authorised owner. Do not offer discounts, refunds, contract changes, or technical guarantees unless the client has given you authority." }
        ],
        exercise: "Write a seven-day check-in email for a fictional client. Include one completed milestone, one question about a blocker, and one next step.",
        quiz: { question: "A customer asks you to approve a discount that is outside your authority. What should you do?", options: ["Approve it to keep the customer happy.", "Explain that you will refer the request to the authorised account owner.", "Ignore the request."], answer: 1, explanation: "Commercial decisions must be made by someone with the correct authority." },
        tools: ["Gmail", "Google Sheets", "Client-approved CRM", "Google Calendar"],
        setupSteps: ["Review the customer's agreed milestones.", "Check the latest status in the approved system.", "Draft a friendly check-in with one clear question.", "Record any blocker and route decisions to the owner.", "Set the next agreed follow-up date."],
        deliverable: "A sample customer check-in email and milestone update.",
        qualityChecks: ["The message reflects verified progress.", "No unauthorised discount or promise is made.", "The next action and owner are clear."]
      }
    ]
  }),
  track({
    id: "accessible-documents", title: "Accessible Documents & Formatting VA", category: "Document services", level: "Beginner", minutes: 30,
    summary: "Create clean, readable documents with consistent headings, useful structure, alt text, and accessible exports.",
    outcome: "A formatted practice document and a document quality checklist.", skills: ["Document formatting", "Heading structure", "Alt text", "PDF QA"],
    lessons: [
      { id: "accessible-doc-structure", title: "Format a document people can navigate", minutes: 9, goal: "Use headings, lists, spacing, and readable typography to make a document easier to use.",
        sections: [
          { heading: "Use structure, not just bold text", body: "A well-structured document uses built-in heading styles in the correct order. This helps readers scan the page and helps assistive technology understand the sections. Do not make every heading manually bold and large; use the editor's heading styles and keep the hierarchy consistent.", bullets: ["Use one clear document title.", "Use Heading 1 for main sections and Heading 2 for subsections.", "Use real bullet and numbered lists.", "Use descriptive link text rather than 'click here'.", "Keep paragraphs short and use sufficient contrast."] },
          { heading: "Make images and tables understandable", body: "Add concise alt text to meaningful images. Mark decorative images appropriately when the editor supports it. Keep tables simple, give them header rows, and avoid using tables only to position text. Check that the document still makes sense when read from top to bottom." }
        ],
        exercise: "Take a plain practice document and reformat it with a title, three main headings, two subheadings, a real bullet list, and two descriptive links.",
        quiz: { question: "What is the best way to create a main section heading?", options: ["Make a normal paragraph bold and large only.", "Apply the document editor's Heading 1 style and use lower heading levels for subsections.", "Use several spaces to centre the text."], answer: 1, explanation: "Built-in heading styles create a meaningful structure for navigation and assistive technology." },
        tools: ["Google Docs", "Microsoft Word if provided by the client", "A screen reader or accessibility checker when available"],
        setupSteps: ["Open a copy of the practice document.", "Apply the correct heading styles in order.", "Replace manual bullets with real list formatting.", "Check link text and table headers.", "Review the document at normal zoom and on a phone."],
        deliverable: "A formatted practice document with a clear heading hierarchy.",
        qualityChecks: ["Heading levels are in logical order.", "Text is readable and has sufficient contrast.", "Links describe their destination.", "Tables are simple and have header rows."]
      },
      { id: "accessible-doc-export", title: "Check images, links, and PDF exports", minutes: 12, goal: "Prepare a clean final document and catch common issues before handoff.",
        sections: [
          { heading: "Review the document before exporting", body: "Check spelling, page breaks, heading order, link destinations, image descriptions, table structure, and document language. Use descriptive filenames and keep an editable source copy. A PDF export can change line breaks or reading order, so open the exported file and inspect it rather than assuming it matches the source.", bullets: ["Check that headings are not stranded at the bottom of a page.", "Check that images have meaningful descriptions where needed.", "Check that links work and have useful labels.", "Check that the PDF text can be selected and read in order."] },
          { heading: "Know the limits of your role", body: "You can follow a client checklist and improve document clarity, but do not claim formal accessibility compliance or certification unless you are qualified and have completed the required audit. Flag issues that need specialist review." }
        ],
        exercise: "Export your formatted practice document as a PDF. Reopen it, check reading order, page breaks, links, and selectable text, then write a short QA note.",
        quiz: { question: "Why should you reopen a PDF after exporting it?", options: ["The source document is always identical to the PDF.", "Exporting can change layout or reading order, so the final file must be checked.", "PDFs do not contain text."], answer: 1, explanation: "The exported file is the deliverable. Inspect the actual PDF before handing it over." },
        tools: ["Google Docs or Microsoft Word", "PDF viewer", "Client-approved accessibility checklist"],
        setupSteps: ["Save an editable source copy.", "Run the spelling and link checks.", "Export to the requested PDF format.", "Open the PDF and inspect every page.", "Write down any issue that needs specialist review."],
        deliverable: "A formatted source document, checked PDF, and QA note.",
        qualityChecks: ["The PDF opens and text is selectable.", "Links work.", "Page breaks and reading order are clear.", "No unsupported compliance claim is made."]
      }
    ]
  })
];
