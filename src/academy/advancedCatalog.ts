import type { AcademyTrack, LessonSection, ToolkitItem } from "./catalog";

export const EXTRA_TRACKS: AcademyTrack[] = [
  {
    id: "google-workspace", title: "Google Workspace & Digital Productivity", category: "Digital productivity", level: "Beginner", minutes: 30,
    summary: "Build dependable Drive, Docs, Sheets, Gmail, and Calendar workflows using free practice accounts and sample data.",
    outcome: "A tidy shared-drive structure, inbox workflow, and weekly calendar routine.", skills: ["Google Drive", "Gmail", "Calendar", "Docs & Sheets"],
    lessons: [
      {
        id: "workspace-drive", title: "Organise files and shared folders", minutes: 8, goal: "Create a file system that is easy to navigate, permission-aware, and safe to hand over.",
        sections: [
          { heading: "Design around how work is found", body: "A folder system should mirror the client's actual projects and recurring work. Start with a small number of clear top-level folders, then use consistent names and dates. Avoid creating a deep maze that only its creator understands.", bullets: ["Use a predictable structure such as Clients / Project / Deliverables / Archive.", "Choose one date format and use it consistently.", "Use descriptive filenames that include the project and version.", "Keep final deliverables separate from drafts and source files."] },
          { heading: "Share with care", body: "Before sharing a folder, check who can access it and whether the person needs view, comment, or edit permission. Never make a folder public simply because it is easier. Remove temporary access when the task ends, following the client's process.", bullets: ["Use the least access needed.", "Check inherited folder permissions.", "Avoid putting passwords, ID scans, or sensitive client data in open folders.", "Confirm the handover location with the client."] }
        ],
        exercise: "Using dummy files, design a folder structure for a fictional online store with product images, supplier documents, weekly reports, and campaign assets. Include a naming convention and access rule.",
        quiz: { question: "A contractor needs to review one final report. What is the safest default?", options: ["Make the entire client drive public.", "Share only the report with the minimum permission needed.", "Send your own account password."], answer: 1, explanation: "Limit access to the exact resource and permission needed. Broad access creates unnecessary risk." },
        template: { title: "Shared-drive structure and naming guide", content: "CLIENT: [Client name]\nTOP-LEVEL FOLDERS\n01_Admin\n02_Projects\n03_Operations\n04_Reports\n05_Archive\n\nFILE NAME: [Client]_[Project]_[Document]_[YYYY-MM-DD]_[v01]\nPERMISSION RULE: [Person / role] — [View / Comment / Edit] — [Reason]\nREVIEW DATE: [Date]\nHANDOVER OWNER: [Name]" }
      },
      {
        id: "workspace-gmail-calendar", title: "Manage inbox and calendar workflows", minutes: 8, goal: "Use labels, filters, calendar buffers, and clear event details to reduce missed work.",
        sections: [
          { heading: "Create a simple inbox routine", body: "Use labels that describe what must happen next, not dozens of categories that nobody maintains. A practical starter set is Action, Waiting, Reference, and Escalate. Filters can help sort predictable messages, but test them before relying on them.", bullets: ["Review urgent messages using the client's agreed rules.", "Draft replies for approval when authority is unclear.", "Track waiting items with a follow-up date.", "Do not auto-delete or forward sensitive messages without approval."] },
          { heading: "Make calendar entries complete", body: "A good event includes the purpose, attendees, correct time zone, meeting link or location, preparation time, and any required documents. Confirm changes instead of silently moving someone else's commitment.", bullets: ["Check time zones and daylight-saving changes.", "Add buffers for travel and context switching.", "Use clear titles and agenda notes.", "Flag conflicts and ask before changing priority meetings."] }
        ],
        exercise: "Build a fictional one-day executive calendar with three meetings, focus time, and a deadline. Add buffers and write a short note explaining one conflict you would escalate.",
        quiz: { question: "A meeting invite arrives without a time zone. What should you do?", options: ["Assume your own local time.", "Confirm the organiser's intended time zone before sending the invite.", "Schedule it at midnight."], answer: 1, explanation: "Time-zone assumptions cause missed meetings. Confirm before committing the calendar." }
      }
    ]
  },
  {
    id: "remote-communication", title: "Remote Communication & Professional Writing", category: "Communication", level: "Beginner", minutes: 28,
    summary: "Write clear updates, ask better questions, handle feedback, and communicate confidently across time zones.",
    outcome: "A reusable communication style guide and polished client update.", skills: ["Professional writing", "Async communication", "Clarifying questions", "Feedback"],
    lessons: [
      {
        id: "communication-clear-messages", title: "Write messages clients can act on", minutes: 7, goal: "Make written communication clear, concise, complete, and easy to respond to.",
        sections: [
          { heading: "Lead with the point", body: "A useful work message tells the reader why you are writing, what has happened, and what you need next. Put the action or decision near the top. Keep background details only when they help the reader decide.", bullets: ["Use a descriptive subject or first line.", "Separate facts from assumptions.", "Ask one clear question at a time when possible.", "Include the deadline and time zone when timing matters."] },
          { heading: "Use a professional tone", body: "Professional writing is respectful and direct, not stiff. Avoid blaming language, vague promises, all-caps urgency, and excessive apologies. If you made an error, acknowledge it, explain the correction, and state how you will prevent a repeat." }
        ],
        exercise: "Rewrite this vague update into a clear one: 'Hi, still working on it. Will send later.' Include what is done, what remains, and a realistic next update time.",
        quiz: { question: "Which update is most useful?", options: ["'Working on it.'", "'The first draft is complete. I am checking links and will share the reviewed file by 3 PM Manila time.'", "'Everything is almost perfect.'"], answer: 1, explanation: "The second message gives a concrete status, remaining action, deliverable, and time expectation." }
      },
      {
        id: "communication-async-handoff", title: "Handle handoffs, feedback, and time zones", minutes: 7, goal: "Keep work moving when clients and teammates are not online at the same time.",
        sections: [
          { heading: "Make handoffs self-contained", body: "A handoff should allow the next person to continue without reconstructing the whole conversation. Include the goal, current status, files, decisions already made, blockers, and next action.", bullets: ["Link to the current working file.", "State what has and has not been checked.", "Name the next owner only when confirmed.", "Mark open questions clearly."] },
          { heading: "Respond to feedback constructively", body: "Confirm that you understand the requested change, clarify any ambiguity, and repeat the agreed deadline if it changes. Do not silently interpret contradictory instructions. Keep a simple change log for work with multiple review rounds." }
        ],
        exercise: "Write an end-of-shift handoff for a social media calendar that is 70% complete, has two posts awaiting approval, and one missing product photo.",
        quiz: { question: "Your shift ends while a task is blocked by missing client information. What is best?", options: ["Leave without mentioning it.", "Send a handoff with completed work, the missing input, and the next action.", "Guess the missing information."], answer: 1, explanation: "A clear handoff preserves context and prevents guesses from becoming client-facing errors." },
        template: { title: "Async handoff note", content: "HANDOFF — [DATE / TIME ZONE]\nGOAL: [Expected outcome]\nCOMPLETED: [What is done + links]\nIN PROGRESS: [Current status]\nWAITING ON: [Missing input / decision]\nCHECKS COMPLETED: [Quality checks]\nNEXT ACTION: [Specific next step]\nOWNER: [Confirmed owner / TBD]\nDEADLINE: [Agreed date and time zone]" }
      }
    ]
  },
  {
    id: "portfolio-proof", title: "VA Portfolio & Proof-of-Skill Builder", category: "Career readiness", level: "Beginner", minutes: 34,
    summary: "Turn practice into honest, polished work samples that show how you think, organise, and deliver.",
    outcome: "Three labelled sample projects and a concise portfolio case study.", skills: ["Portfolio planning", "Case studies", "Quality assurance", "Ethical proof"],
    lessons: [
      {
        id: "portfolio-concept-project", title: "Create a credible concept project", minutes: 8, goal: "Demonstrate a useful workflow without pretending a fictional project was paid client work.",
        sections: [
          { heading: "Choose a realistic brief", body: "Pick one service and one fictional business. Give the project a clear problem, audience, constraints, and deliverable. A narrow brief is easier to finish and easier for a client to evaluate.", bullets: ["Use a fictional business or a real public example only when your use is permitted.", "Label the work 'self-initiated concept project' or 'practice sample'.", "Show the brief, your process, and the finished deliverable.", "Do not invent client results, testimonials, or confidential data."] },
          { heading: "Show the thinking", body: "A strong sample explains why you made key decisions. Include a short before-and-after explanation, quality checks, and what you would ask a real client before publishing or sending the work." }
        ],
        exercise: "Create a one-page sample for a fictional business: choose a task, write the brief, list the steps, and define three quality checks. Label it as a concept project.",
        quiz: { question: "How should a self-created sample be labelled?", options: ["Completed paid client project.", "Self-initiated concept or practice project.", "A client testimonial."], answer: 1, explanation: "Clear labels demonstrate integrity. Clients can still evaluate your process and skill." }
      },
      {
        id: "portfolio-case-study", title: "Write a portfolio case study", minutes: 8, goal: "Present your sample work in a way a potential client can scan and understand.",
        sections: [
          { heading: "Use a simple case-study structure", body: "A compact case study explains the situation, objective, your role, the process, the deliverable, and the checks you completed. If there was no real client, say so. Do not add performance metrics unless you measured them.", bullets: ["Context: fictional or real-with-permission.", "Objective: what the work needed to achieve.", "Process: steps and tools actually used.", "Deliverable: screenshots or a shareable sample.", "Reflection: what you would improve with client feedback."] },
          { heading: "Make proof easy to review", body: "Use readable screenshots, consistent headings, and a short caption. Remove personal information and any client data you do not have permission to share. Provide a view-only link or a PDF when appropriate." }
        ],
        exercise: "Draft a 150-word case study for a practice inbox-management workflow. Include the concept-project label, process, deliverable, and quality checks.",
        quiz: { question: "You have no measured result for a sample project. What should you write?", options: ["Invent a percentage improvement.", "Describe the deliverable and quality checks without claiming unmeasured impact.", "Add a fake client quote."], answer: 1, explanation: "Honest evidence is stronger than impressive but unsupported numbers." },
        template: { title: "Portfolio case-study outline", content: "PROJECT: [Name]\nLABEL: [Self-initiated concept / practice sample / client work with permission]\nCONTEXT: [Business type and scenario]\nOBJECTIVE: [What needed to be achieved]\nMY ROLE: [What I personally did]\nPROCESS: [Steps and tools genuinely used]\nDELIVERABLE: [Link / screenshot]\nQUALITY CHECKS: [Checks performed]\nRESULT: [Measured result only, or 'not measured']\nREFLECTION: [What I would improve next]" }
      }
    ]
  },
  {
    id: "job-search", title: "VA Job Search & Application Strategy", category: "Career readiness", level: "Beginner", minutes: 32,
    summary: "Read job posts critically, tailor applications, track follow-ups, and recognise suspicious offers before sharing information.",
    outcome: "A targeted application tracker and a tailored application message.", skills: ["Job-post analysis", "Application writing", "Scam awareness", "Follow-up"],
    lessons: [
      {
        id: "job-post-analysis", title: "Read job posts and map your fit", minutes: 8, goal: "Identify the real requirements in a job post and connect them to evidence you can honestly show.",
        sections: [
          { heading: "Separate must-haves from preferences", body: "Look for the client's outcomes, recurring tasks, required tools, schedule, communication expectations, and experience level. A long list of tools may contain both essential requirements and items the client is willing to teach.", bullets: ["Highlight the top three outcomes.", "Map each requirement to real experience or a labelled practice sample.", "Identify gaps you can close with a short practice task.", "Do not claim advanced skill because you watched one tutorial."] },
          { heading: "Check the opportunity", body: "Be cautious when a supposed employer asks you to pay to get hired, buy gift cards, move money through your personal account, share one-time passcodes, or provide sensitive identity information before the employer and process are verified. Check the company through independent official channels." }
        ],
        exercise: "Choose a sample VA job post and make a two-column fit map: requirement on the left, genuine evidence or learning gap on the right.",
        quiz: { question: "A recruiter asks you to pay a 'processing fee' before an interview. What should you do?", options: ["Pay quickly to secure the role.", "Pause, verify the company independently, and do not pay to obtain a job.", "Send your banking password instead."], answer: 1, explanation: "Requests for upfront job fees are a serious warning sign. Verify through independent official channels and protect your financial information." }
      },
      {
        id: "job-application-followup", title: "Write tailored applications and follow up", minutes: 8, goal: "Write a concise application that connects the client's needs to genuine evidence.",
        sections: [
          { heading: "Make the first lines relevant", body: "A strong application shows that you understood the job. Mention the specific workflow you can support, one relevant example, and the next step you are proposing. Avoid generic claims such as 'I can do anything' or long biographies.", bullets: ["Use the client's role title or project name accurately.", "Connect one requirement to a real example.", "Link a relevant sample and label practice work honestly.", "Proofread names, dates, links, and availability."] },
          { heading: "Follow up professionally", body: "If the post allows follow-ups, send one brief message after a reasonable interval. Add context or a useful clarification rather than repeating 'Any update?'. Respect a no, a closed post, or a request not to contact." }
        ],
        exercise: "Write a 100-word application for a fictional customer-support VA role. Include one relevant proof point, one tool you genuinely know, and a polite next step.",
        quiz: { question: "What should a tailored application prioritise?", options: ["A generic list of every skill.", "The client's needs, matching evidence, and a clear next step.", "An exaggerated claim that you have used every tool."], answer: 1, explanation: "Relevant evidence makes it easier for a client to see how you could contribute." },
        template: { title: "Tailored VA application message", content: "SUBJECT: Application — [Role / Project]\n\nHi [Name],\n\nI noticed you need support with [specific workflow from the job post]. I can help with [relevant task] using [tool or process genuinely familiar to me].\n\nA relevant example is [real experience or clearly labelled practice sample + link]. I would approach your workflow by [one practical step].\n\nI am available [accurate schedule / time zone]. Would you be open to a short conversation about your priorities?\n\nThank you,\n[Your name]" }
      }
    ]
  },
  {
    id: "client-discovery", title: "Client Discovery Calls & Proposal Writing", category: "Freelance business", level: "Intermediate", minutes: 36,
    summary: "Lead a useful discovery conversation, define scope, and write proposals that set clear expectations.",
    outcome: "A discovery-call agenda and a scope-based proposal draft.", skills: ["Discovery calls", "Scope definition", "Proposal writing", "Expectation setting"],
    lessons: [
      {
        id: "discovery-call", title: "Lead a focused discovery conversation", minutes: 8, goal: "Understand a prospect's workflow, pain points, constraints, and desired outcome before proposing work.",
        sections: [
          { heading: "Ask before you pitch", body: "A discovery call is not a speech about your services. Invite the prospect to explain what is not working, how the task is handled today, and what a successful result would look like. Ask follow-up questions about volume, frequency, tools, deadlines, and approval.", bullets: ["What task takes the most time each week?", "What happens when this task is delayed or missed?", "What does a successful handoff look like?", "Who approves the work and who provides access?", "What is the first priority if we begin?"] },
          { heading: "Confirm boundaries", body: "Clarify which actions you may complete independently and which require approval. Confirm working hours, response windows, time zones, access, confidentiality expectations, and any tasks outside your competence or authority." }
        ],
        exercise: "Prepare a 15-minute discovery-call agenda for a small business owner who needs inbox and calendar support. Include five questions and a closing summary.",
        quiz: { question: "A prospect describes a broad task but cannot define success. What is best?", options: ["Promise to handle everything.", "Ask targeted questions and agree on a measurable first outcome.", "Start work without scope or approval."], answer: 1, explanation: "A defined first outcome creates a manageable scope and prevents assumptions." }
      },
      {
        id: "proposal-scope", title: "Write a clear proposal and scope of work", minutes: 8, goal: "Turn discovery notes into deliverables, assumptions, exclusions, timelines, and review points.",
        sections: [
          { heading: "Write deliverables clients can verify", body: "Avoid vague promises such as 'manage everything'. Describe outputs, frequency, quality checks, dependencies, and who approves them. State assumptions such as access being provided on time or source material being complete.", bullets: ["List the included tasks and outputs.", "Define what is excluded or needs separate approval.", "State the working schedule and communication rhythm.", "Include client dependencies and approval time.", "Describe how additional requests are handled."] },
          { heading: "Keep commercial terms explicit", body: "Record the agreed fee, billing schedule, currency, payment method, review rounds, start date, and cancellation or change process in the final agreement. Do not invent legal terms; use an appropriate agreement and seek qualified advice for legal questions." }
        ],
        exercise: "Draft a one-page scope for weekly inbox support. Include deliverables, exclusions, client dependencies, review cadence, and placeholders for agreed commercial terms.",
        quiz: { question: "The client adds a new recurring task outside the agreed scope. What should you do?", options: ["Do it indefinitely without discussion.", "Clarify the request and agree on scope, priority, timing, and any fee change before proceeding.", "Ignore the client."], answer: 1, explanation: "Scope changes should be acknowledged and agreed rather than silently absorbed or ignored." },
        template: { title: "VA proposal and scope outline", content: "PROPOSAL: [Service]\nCLIENT: [Name]\nBUSINESS NEED: [Problem / desired outcome]\nINCLUDED DELIVERABLES\n1. [Output + frequency + quality standard]\n2. [Output + frequency + quality standard]\n3. [Output + frequency + quality standard]\nEXCLUSIONS: [Out-of-scope tasks]\nCLIENT DEPENDENCIES: [Access / approvals / materials]\nSCHEDULE & TIME ZONE: [Agreed hours]\nCOMMUNICATION: [Channel / update cadence]\nREVIEW: [Review rounds / approval process]\nCOMMERCIAL TERMS: [Agreed fee / currency / billing schedule]\nCHANGE PROCESS: [How additional work is approved]\nNEXT STEP: [Approval / agreement / kickoff]" }
      }
    ]
  }
  ,
{
  "id": "canva-design-va",
  "title": "Canva & Graphic Design VA",
  "category": "Creative services",
  "level": "Beginner",
  "minutes": 42,
  "summary": "Create clean social graphics and branded document layouts from a client brief, then package editable and export-ready files.",
  "outcome": "A five-piece sample content set, a design brief, and a client-ready handoff.",
  "skills": [
    "Canva workflow",
    "Brand consistency",
    "Layout hierarchy",
    "Export and handoff"
  ],
  "lessons": [
    {
      "id": "canva-brief-to-layout",
      "title": "Turn a brief into a design layout",
      "minutes": 12,
      "goal": "Translate a short client brief into a consistent, readable design before decorating it.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A design VA is responsible for translating approved content into a visual layout. You are not automatically responsible for inventing a brand strategy, changing claims, or publishing content. Ask for the logo, brand colours, fonts, target audience, dimensions, approved copy, and examples the client likes. If an input is missing, mark it as a question instead of choosing a random substitute.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with Canva Free at canva.com. Create a free account, then choose Create a design → Instagram Post (1080 × 1080) or enter the exact size from the brief. Open a blank page first so you learn the layout instead of copying a random template. Use Text for the headline and supporting copy, Elements for simple shapes, and Uploads only for client-approved logos and images. Keep one headline style, one body style, and two or three approved colours. Before delivery, click Share to create the approved view-only link or Download → PNG to export. Use free elements or client-supplied assets so you do not accidentally deliver a paid or watermarked element. Adobe Express is an alternative for simple layouts; the free-plan features can change.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Read the brief and highlight the one main message. 2. Identify the audience and the action the viewer should take. 3. Confirm the canvas size and platform. 4. Build a simple hierarchy: headline first, supporting text second, details third. 5. Use the supplied brand assets and a small set of consistent colours and type styles. 6. Check contrast and mobile readability at actual viewing size. 7. Save an editable source and export a preview for approval.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A fictional bakery asks for a square weekend promo. The brief says the offer is “Buy 1, Get 1 on selected pastries,” the promotion runs Saturday only, and the call to action is “Visit our shop.” The design should make the offer and Saturday condition easy to see. Do not add a discount percentage or claim that all products are included.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Before delivery, compare the artwork against the written brief. Confirm that the offer, date, conditions, spelling, and call to action are exact. Use readable type, safe margins, and licensed or client-supplied images. Label practice work as a concept sample.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a 1080 × 1080 concept promo for a fictional neighbourhood bakery. Write the brief first, then create a headline, offer block, supporting line, and call to action. Export PNG and keep the editable source.",
      "quiz": {
        "question": "The brief does not say whether the offer applies to every pastry. What should you do?",
        "options": [
          "Design it as if every pastry is included.",
          "Ask the client to confirm the eligible products before finalising the claim.",
          "Remove all offer conditions to make the graphic cleaner."
        ],
        "answer": 1,
        "explanation": "The visual must not broaden or change the approved offer. Confirm the eligible products and show the condition clearly."
      },
      "template": {
        "title": "Design brief checklist",
        "content": "CLIENT / BRAND: [Name]\nPURPOSE: [What should this design achieve?]\nAUDIENCE: [Who will view it?]\nPLATFORM / SIZE: [Dimensions]\nAPPROVED COPY: [Exact text]\nBRAND ASSETS: [Logo / colours / fonts]\nIMAGES: [Client-supplied / licensed source]\nMUST INCLUDE: [Offer / date / CTA]\nMUST AVOID: [Unapproved claims]\nAPPROVER: [Name]\nDELIVERY: [Editable file + export format]"
      }
    },
    {
      "id": "canva-brand-kit-delivery",
      "title": "Build a repeatable brand kit and deliver files",
      "minutes": 10,
      "goal": "Make a small set of designs feel like one campaign and hand over files the client can actually use.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Clients often ask for several posts that should look related. A brand kit is a short set of rules for colours, typography, logo use, spacing, and image treatment. For a beginner project, use the client’s approved brand guide; if none exists, propose a simple draft and get approval before treating it as final.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Create a one-page style sheet with approved colours and font pairings. 2. Choose a repeatable grid and spacing scale. 3. Build one master post and duplicate it for the other messages. 4. Change the content while keeping the visual system stable. 5. Check that each post works on its own and as a set. 6. Name files by campaign, platform, and date. 7. Deliver exports plus editable links with the correct access permissions.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "For a five-post café campaign, use one headline style, one body style, a consistent logo position, and a repeated photo treatment. Each post has a different message, but the viewer can recognise that the posts belong together.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check brand spelling, logo clear space, text contrast, image rights, and export dimensions. Open the share link in a private browser window to confirm that the intended reviewer can access it. Do not make the entire workspace public just to share one file.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a five-post concept set for a fictional café. Include a mini style sheet and a delivery folder with numbered exports and an editable source link.",
      "quiz": {
        "question": "What is the best way to make five campaign posts feel consistent?",
        "options": [
          "Use a different font and colour palette on every post.",
          "Use a small approved style system and vary the content within it.",
          "Copy the first post without checking whether the new message fits."
        ],
        "answer": 1,
        "explanation": "Consistency comes from repeatable rules, while each design still needs to fit its own message."
      }
    }
  ]
},
{
  "id": "short-video-editing-va",
  "title": "Short-Form Video Editing VA",
  "category": "Creative services",
  "level": "Beginner",
  "minutes": 44,
  "summary": "Turn supplied clips and a clear brief into short vertical videos with clean pacing, readable captions, and organised source files.",
  "outcome": "A labelled practice reel, caption file, and export checklist.",
  "skills": [
    "Editing workflow",
    "Vertical video",
    "Captions",
    "Audio and export QA"
  ],
  "lessons": [
    {
      "id": "video-edit-brief",
      "title": "Plan a short video before editing",
      "minutes": 12,
      "goal": "Convert a raw clip folder into a clear 15–45 second edit plan.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A video-editing VA organises and edits approved footage. You need to know the platform, target duration, aspect ratio, message, hook, call to action, music rules, caption style, and approval process. Do not use unlicensed music or footage, and do not invent claims or testimonials in the edit.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with CapCut Desktop/Mobile or DaVinci Resolve Free. Create a new project and import only the footage supplied for the task. Set the canvas to vertical 9:16 for Reels/Shorts/TikTok when the brief asks for vertical video. Drag the clip to the timeline, split or trim unwanted pauses, add captions, and replay every caption while listening to the audio. Keep the voice clear above the music. Export a review copy first; for a common vertical delivery, use MP4 at 1080 × 1920 if the source supports it. Watch the exported file from start to finish. Do not use music or stock footage unless the client has approved the licence.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Watch every source clip once before cutting. 2. Rename or group clips by scene. 3. Write the one-sentence message. 4. Select the strongest opening moment. 5. Build a rough sequence: hook, explanation, proof or demonstration, CTA. 6. Remove pauses that do not add meaning. 7. Add captions and safe margins. 8. Export a low-resolution review copy before the final file.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A fictional fitness coach supplies three clips showing a simple stretch. The brief asks for a 25-second vertical tip. The edit opens with the problem, shows the movement, adds a short safety reminder supplied by the coach, and closes with the approved CTA. You do not add medical claims.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that the video is the correct aspect ratio, the opening is understandable without sound, captions match the spoken words, text is not hidden by platform controls, and music is approved. Keep the source project so revisions are possible.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Use supplied or self-recorded footage to create a 20–30 second practice reel. Write a shot list and timeline before editing. Label it as a practice sample.",
      "quiz": {
        "question": "A client asks you to add a “guaranteed results in 7 days” caption, but no evidence is supplied. What should you do?",
        "options": [
          "Add it because the client requested it.",
          "Pause and request approved substantiation or neutral wording.",
          "Make the text smaller so fewer people notice it."
        ],
        "answer": 1,
        "explanation": "A VA should not create or amplify unsupported claims. Request evidence and approval or suggest accurate wording."
      },
      "template": {
        "title": "Short video edit brief",
        "content": "GOAL: [Message / action]\nPLATFORM: [Where will it be posted?]\nFORMAT: [9:16 / 1:1 / 16:9]\nDURATION: [Seconds]\nSOURCE CLIPS: [Folder / filenames]\nHOOK: [Opening line / moment]\nKEY POINTS: [1–3 points]\nCAPTIONS: [Style / language]\nAUDIO: [Approved track / voice]\nCTA: [Approved call to action]\nEXPORT: [Resolution / file type]\nAPPROVER: [Name]"
      }
    },
    {
      "id": "video-edit-captions-export",
      "title": "Create captions, clean audio, and export correctly",
      "minutes": 10,
      "goal": "Finish an edit so viewers can understand it and the client receives the correct file.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Captions are not decoration: they make speech easier to follow in sound-off viewing and support accessibility. Auto-captions can mishear names, technical words, accents, and numbers. Always review them against the source audio.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Generate or type a first caption pass. 2. Replay the video while reading each line. 3. Correct names, punctuation, timing, and line breaks. 4. Keep captions short enough to read comfortably. 5. Balance voice and music so speech remains clear. 6. Check the first and final frames. 7. Export using the client’s requested dimensions and format. 8. Watch the exported file from beginning to end, not just the editor preview.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A speaker says “Q3 onboarding” but auto-captioning writes “cute onboarding.” The editor should correct the phrase, replay that moment, and confirm the caption appears at the same time as the spoken words.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check sync, spelling, audio peaks, black frames, unintended overlays, aspect ratio, file size, and file name. Keep a clean version without burned-in captions only if the client asked for it. Never overwrite the source footage.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create captions for a 30-second practice clip, review every line, export MP4, and complete a five-point QA note.",
      "quiz": {
        "question": "Why must auto-captions be reviewed manually?",
        "options": [
          "They are always legally perfect.",
          "They can mishear names, numbers, and technical terms.",
          "Captions do not need to match the audio."
        ],
        "answer": 1,
        "explanation": "Automatic transcription is a draft. A human review catches errors that could change meaning."
      }
    }
  ]
},
{
  "id": "podcast-youtube-va",
  "title": "Podcast & YouTube Operations VA",
  "category": "Content operations",
  "level": "Beginner",
  "minutes": 42,
  "summary": "Support creators with episode preparation, asset organisation, upload metadata, publishing checklists, and post-release follow-through.",
  "outcome": "A sample episode folder, upload checklist, and show-notes draft.",
  "skills": [
    "Episode workflow",
    "Metadata",
    "Show notes",
    "Publishing QA"
  ],
  "lessons": [
    {
      "id": "podcast-episode-workflow",
      "title": "Prepare an episode from raw files",
      "minutes": 11,
      "goal": "Organise episode assets so an editor or creator can publish without hunting for missing files.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Podcast and YouTube support includes file organisation, show notes, timestamps, thumbnails, metadata, and scheduling. The creator owns the opinions, claims, final edit, and publishing approval. Do not edit a guest quote to change its meaning or publish an episode before approval.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Begin with Google Drive, Google Docs, and Google Sheets. Create one episode folder with 01_RAW, 02_EDIT, 03_THUMBNAIL, 04_CAPTIONS, and 05_FINAL subfolders. Use clear filenames such as EP012_guestname_audio_v1. Audacity is a free option for inspecting audio and making simple approved edits; do not change the creator's meaning or remove a guest statement without approval. Draft show notes and timestamps in Docs, then compare each timestamp against the final exported episode. YouTube Studio should be used only through the creator's authorised account. Save uploads as drafts and wait for the creator's approval before scheduling or publishing.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Create an episode folder using the agreed naming format. 2. Confirm the recording file, guest name, episode title, release date, and links. 3. Separate raw audio/video, edited masters, thumbnail, captions, and show notes. 4. Draft metadata from the approved episode content. 5. Verify all names and external links. 6. Prepare a review checklist and send the creator a single organised handoff.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "For a fictional interview episode, create folders for RAW, EDITED, THUMBNAIL, CAPTIONS, SHOW-NOTES, and PROMO. Add an episode number to each file name and keep a “needs approval” note beside draft assets.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check guest spelling, title accuracy, timestamps, links, file version, and permissions. Keep raw files unchanged and use a copy for editing. Confirm whether the guest has approved the final episode and any promotional clips.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Build a mock episode folder from sample files. Draft a title, 100-word description, three timestamps, and a handoff note.",
      "quiz": {
        "question": "A draft thumbnail includes a guest photo that the guest has not approved for promotion. What should you do?",
        "options": [
          "Publish it because the episode is public.",
          "Ask the creator to confirm image permission before scheduling the thumbnail.",
          "Use the photo on every social channel."
        ],
        "answer": 1,
        "explanation": "Publishing permission for an episode does not automatically confirm permission for every promotional use."
      }
    },
    {
      "id": "podcast-show-notes",
      "title": "Write show notes and upload metadata",
      "minutes": 10,
      "goal": "Prepare accurate episode details that help viewers understand what the episode covers.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Show notes summarise the episode and help viewers decide whether to watch. They should reflect what was actually said, not promise information that is absent. Use approved links and identify affiliate or sponsored links according to the creator’s instructions and applicable rules.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Read the transcript or listen to the episode. 2. Write a one-sentence summary. 3. List three to five main topics in the order discussed. 4. Add timestamps only after checking them against the final edit. 5. Insert approved resources and guest links. 6. Add the creator’s approved CTA. 7. Preview the description on mobile and desktop.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A 20-minute episode discusses remote work routines, client communication, and task tracking. The notes should list those topics and link to the tools actually mentioned. Do not add a tool sponsor that was not in the recording.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that every timestamp points to the right moment, the guest’s name is correct, the links open, the description is not misleading, and the thumbnail is readable at small size.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Write show notes for a fictional 15-minute episode. Include an accurate summary, three topic bullets, two verified timestamps, and one approved CTA.",
      "quiz": {
        "question": "What should a timestamp represent?",
        "options": [
          "A guessed time based on the outline.",
          "The verified start of a topic in the final edited episode.",
          "The time the file was uploaded."
        ],
        "answer": 1,
        "explanation": "Timestamps must match the final published timeline, because editing can change the timing."
      },
      "template": {
        "title": "Episode publishing checklist",
        "content": "EPISODE: [Number / title]\nCREATOR / GUEST: [Verified names]\nFINAL MASTER: [File link]\nTHUMBNAIL: [Approved file]\nTITLE: [Approved title]\nDESCRIPTION: [Accurate summary]\nTIMESTAMPS: [Verified against final edit]\nLINKS: [Tested links]\nCAPTIONS: [Reviewed file]\nPERMISSIONS: [Guest / music / image checks]\nSCHEDULE: [Date / time zone]\nFINAL APPROVAL: [Name / status]"
      }
    }
  ]
},
{
  "id": "crm-email-va",
  "title": "CRM & Email Marketing Operations VA",
  "category": "Marketing operations",
  "level": "Intermediate",
  "minutes": 46,
  "summary": "Maintain clean customer records, build approved segments, and prepare email campaigns with careful QA and consent awareness.",
  "outcome": "A clean sample CRM pipeline and a campaign QA report.",
  "skills": [
    "CRM hygiene",
    "Segmentation",
    "Email QA",
    "Consent-aware workflows"
  ],
  "lessons": [
    {
      "id": "crm-clean-records",
      "title": "Clean and maintain CRM records",
      "minutes": 12,
      "goal": "Keep customer records accurate, consistent, and useful to the team.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A CRM is a shared record of contacts, companies, activities, and opportunities. A VA may clean duplicates, standardise fields, and log activities, but must follow the client’s data policy and never guess missing personal details. Do not export customer lists to personal devices or use them for unrelated outreach.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with a practice workspace in HubSpot's free CRM tools or a dummy Google Sheets contact list. Learn the basic record fields first: contact name, company, source, status, owner, next action, and last-contact date. Use fake contacts while practising. For email campaigns, use the client's approved email platform (for example, Mailchimp if the account and plan support the task). Check consent and unsubscribe rules before importing or sending any contact list. Build one draft, send a test to yourself, inspect desktop and mobile layouts, check every link, and ask for approval before a real campaign is sent.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Confirm which fields are required. 2. Export or work in an approved view. 3. Identify duplicates using agreed identifiers such as email plus company. 4. Check records before merging. 5. Standardise dates, country codes, and status labels. 6. Mark uncertain records for review. 7. Record what changed and how many records were affected.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A sample CRM has “Acme Ltd”, “ACME Limited”, and “Acme” with the same verified company domain but different contacts. Do not merge all contacts into one person. Standardise the company record only if the CRM rules support it, and preserve distinct people.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check for accidental merges, missing consent status, incorrect owner assignments, and deleted notes. Keep a before/after count and a list of exceptions. Ask before deleting records or changing a customer’s marketing permission.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Use a dummy contact spreadsheet to find duplicates, standardise company names, and create an exception list for records that need a human decision.",
      "quiz": {
        "question": "Two contacts share a company domain but have different names and emails. What should you do?",
        "options": [
          "Merge them into one contact.",
          "Keep them as separate people and link them to the same company if appropriate.",
          "Delete one as a duplicate."
        ],
        "answer": 1,
        "explanation": "Different people at the same organisation are not duplicates. Only merge records when the matching rules confirm they represent the same entity."
      }
    },
    {
      "id": "crm-campaign-qa",
      "title": "Prepare and quality-check an email campaign",
      "minutes": 12,
      "goal": "Set up an approved email campaign and catch errors before it reaches subscribers.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Email marketing requires accurate audience selection, approved copy, and correct links. The client decides the marketing purpose and legal basis for sending. A VA should not add scraped contacts, bypass unsubscribes, or send a campaign to an unapproved audience.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Confirm the campaign goal and audience segment. 2. Check the approved subject line, preview text, body, sender name, and reply-to address. 3. Verify the segment rules and suppression list. 4. Test every link and button. 5. Preview desktop and mobile layouts. 6. Send a test to the approved reviewer. 7. Schedule only after written approval. 8. After send, capture the report without interpreting results beyond the agreed metrics.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A newsletter is intended for subscribers who opted into product updates. Before scheduling, check that the segment excludes unsubscribed contacts, the CTA goes to the correct landing page, and the test email shows the correct date and product name.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check audience count, unsubscribe link, sender identity, spelling, link destinations, image alt text, mobile layout, and send time zone. Do not promise open or conversion rates. Document the final approver and schedule.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a mock campaign QA report for a fictional product update. List the audience, tested links, mobile checks, unsubscribe check, and approval status.",
      "quiz": {
        "question": "A list contains contacts marked unsubscribed. Should they remain in the send segment?",
        "options": [
          "Yes, because they are old customers.",
          "No. Respect the suppression status and the client’s consent process.",
          "Only if the email is sent late at night."
        ],
        "answer": 1,
        "explanation": "Unsubscribe and suppression preferences must be respected. A VA must not override them."
      },
      "template": {
        "title": "Email campaign QA sheet",
        "content": "CAMPAIGN: [Name]\nAUDIENCE: [Approved segment]\nSUPPRESSION: [Unsubscribed / bounced exclusions checked]\nSUBJECT / PREVIEW: [Approved copy]\nSENDER / REPLY-TO: [Verified]\nLINKS: [All tested]\nMOBILE / DESKTOP: [Previewed]\nIMAGES / ALT TEXT: [Checked]\nTEST SEND: [Reviewer / time]\nAPPROVAL: [Written approval reference]\nSCHEDULE: [Date / time zone]\nPOST-SEND REPORT: [Metrics captured]"
      }
    }
  ]
},
{
  "id": "wordpress-support-va",
  "title": "WordPress Website Support VA",
  "category": "Website operations",
  "level": "Intermediate",
  "minutes": 42,
  "summary": "Handle routine content updates and website QA safely without changing code or making unapproved site-wide changes.",
  "outcome": "A staging-site content update and a website QA checklist.",
  "skills": [
    "CMS navigation",
    "Content updates",
    "Staging and backups",
    "Website QA"
  ],
  "lessons": [
    {
      "id": "wordpress-content-update",
      "title": "Update pages and posts safely",
      "minutes": 11,
      "goal": "Make a small content update while protecting the live site and existing layout.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A WordPress support VA may update approved text, images, links, and page metadata. You are not expected to write custom code or change plugins, themes, DNS, payment settings, or security controls without authorisation. Ask whether the client has a staging site and backup process before editing.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with a local practice site using Local (LocalWP) or a client-provided staging site. Do not learn by experimenting on a live business website. Sign in only with an individual account the client has authorised. In WordPress, use Pages → All Pages to open a draft, make the approved text or image change, then use Preview to check desktop and mobile. Check headings, links, alt text, and buttons. Save a screenshot and note what changed. Do not install plugins, change themes, edit code, or update the live site unless the client has explicitly approved the action and a backup/rollback process is agreed.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Confirm the exact page and requested change. 2. Check whether you are on staging or live. 3. Open the correct page and duplicate the current content if the workflow requires it. 4. Edit only the approved sections. 5. Preview desktop and mobile. 6. Check links, headings, image alt text, and formatting. 7. Save a draft for review unless publishing authority is explicit. 8. Record the URL and changes made.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A client asks you to replace a phone number on the Contact page. Confirm the new number in writing, update only that field, preview the page, click the call link on mobile, and send the preview URL for approval.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check spelling, layout, image rights, internal links, accessibility labels, and the page status. Never install a plugin, change a theme, or publish a high-impact change without approval and a rollback plan.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "On a practice WordPress site, update a fictional About page heading and one paragraph. Submit before/after screenshots and a change note.",
      "quiz": {
        "question": "You notice a plugin update banner while editing a page. What should you do?",
        "options": [
          "Update every plugin immediately.",
          "Leave the plugin update alone and ask the authorised site owner about maintenance.",
          "Delete the plugin."
        ],
        "answer": 1,
        "explanation": "Plugin updates can affect site functionality. They belong in the authorised maintenance workflow, not an unrelated content task."
      }
    },
    {
      "id": "wordpress-site-qa",
      "title": "Run a simple website quality check",
      "minutes": 10,
      "goal": "Check the visitor experience after an approved content update.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A website QA check is a structured review of visible pages and key links. It is not a security audit or a guarantee that the site is bug-free. Use a test checklist, capture reproducible issues, and avoid making unapproved fixes.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Open the page in a private browser window. 2. Check desktop and mobile widths. 3. Follow each changed link. 4. Check images and text wrapping. 5. Test the main call to action. 6. Confirm that forms show the expected success message using test data only. 7. Capture screenshots with the URL and device size. 8. Report severity and steps to reproduce.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "The updated Contact page displays correctly on desktop, but the phone button is cut off on a narrow screen. Record the device width, browser, page URL, and screenshot; do not edit the theme CSS unless authorised.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Do not enter real customer information into test forms. Do not expose admin URLs or credentials in screenshots. Separate confirmed defects from visual suggestions.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Run a QA check on a demo page and create a three-item issue log with steps to reproduce and screenshots.",
      "quiz": {
        "question": "What makes a useful bug report?",
        "options": [
          "“The site is broken.”",
          "A page URL, device/browser, steps to reproduce, expected result, actual result, and evidence.",
          "A guess about which plugin caused it."
        ],
        "answer": 1,
        "explanation": "A reproducible report lets the developer investigate without guessing."
      }
    }
  ]
},
{
  "id": "course-community-va",
  "title": "Online Course & Community Operations VA",
  "category": "Community & education",
  "level": "Beginner",
  "minutes": 40,
  "summary": "Support online learning communities with enrolment checks, course updates, moderation queues, and learner communications.",
  "outcome": "A learner support SOP, moderation escalation guide, and course update checklist.",
  "skills": [
    "Learner support",
    "Community moderation",
    "Course operations",
    "Escalation"
  ],
  "lessons": [
    {
      "id": "course-learner-support",
      "title": "Support learners from enrolment to completion",
      "minutes": 11,
      "goal": "Help learners navigate a course while keeping access and progress records accurate.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Course operations VAs help with enrolment, login troubleshooting, lesson links, reminders, and learner questions. You should not change grades, issue refunds, promise certifications, or disclose student records unless the course owner’s policy explicitly authorises the action.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with a private test space in Discord or another community platform the client has approved. Create a small set of channels such as announcements, questions, resources, and introductions. Write simple channel descriptions and pin the approved community rules. Practise answering a fictional learner question, tagging it by topic, and escalating a safety or billing issue to the owner. Use Google Drive or Notion for a simple FAQ and resource index. Never publish announcements, remove members, change permissions, or promise refunds without the community owner's rules and approval.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Verify the learner using the approved identity check. 2. Identify the course and exact issue. 3. Check the approved help article and current enrolment status. 4. Give one clear troubleshooting step at a time. 5. Escalate billing, identity, accessibility, or technical issues outside your permission. 6. Record the resolution in the approved support system. 7. Close the ticket only after confirming the learner can continue.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A learner says Lesson 3 is locked. Check the course access rule and enrolment status. If the lesson requires Lesson 2 completion, explain the rule. If the record looks wrong, send the course admin the learner ID and evidence rather than manually unlocking every lesson.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that you are communicating with the correct learner, sharing only their own information, and using current course instructions. Never ask for a password or one-time code.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Write a response to a fictional learner who cannot open a lesson. Include one troubleshooting step, what information is safe to request, and when to escalate.",
      "quiz": {
        "question": "A learner asks you to change their grade because they need a certificate. What should you do?",
        "options": [
          "Change it to help them.",
          "Escalate to the authorised instructor or course administrator.",
          "Tell other students about the request."
        ],
        "answer": 1,
        "explanation": "Grades and certification decisions belong to authorised course staff, not a support assistant."
      }
    },
    {
      "id": "course-community-moderation",
      "title": "Moderate a learning community responsibly",
      "minutes": 10,
      "goal": "Keep a community welcoming, useful, and safe by following a clear moderation policy.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Community moderators apply the owner’s written rules consistently. They do not invent penalties or argue publicly with members. Follow the escalation process for harassment, threats, self-harm disclosures, privacy incidents, and illegal content.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Read the community rules and moderation matrix. 2. Review the whole thread before acting. 3. Distinguish a disagreement from harassment or spam. 4. Use the least intrusive action allowed by policy. 5. Record the action and evidence in the moderator log. 6. Escalate high-risk cases immediately. 7. Share a neutral explanation when policy permits. 8. Review repeat patterns with the community owner.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A member posts the same promotional link repeatedly. If the rules prohibit spam, remove or hide it using the approved process, log the action, and send the standard notice. If the post contains a threat, do not handle it as ordinary spam; escalate immediately.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Protect member privacy, avoid screenshots in public channels, and do not share private moderation notes. Apply the same rules regardless of a member’s status or popularity.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a moderation decision log for three fictional cases: duplicate promotion, a heated disagreement, and a credible threat. Identify what you handle and what you escalate.",
      "quiz": {
        "question": "A post contains a credible threat. What is the correct response?",
        "options": [
          "Treat it as normal disagreement.",
          "Follow the urgent safety escalation process and preserve the relevant evidence privately.",
          "Make fun of the poster publicly."
        ],
        "answer": 1,
        "explanation": "Threats require the platform or organisation’s urgent safety process, not public argument."
      },
      "template": {
        "title": "Community moderation log",
        "content": "DATE / TIME: [With time zone]\nCHANNEL / THREAD: [Location]\nCASE ID: [ID]\nRULE / POLICY: [Relevant rule]\nOBSERVED FACTS: [Neutral description]\nACTION TAKEN: [Approved action]\nMEMBER NOTICE: [If permitted]\nESCALATED TO: [Role / person]\nEVIDENCE LOCATION: [Restricted link]\nFOLLOW-UP: [Next check]"
      }
    }
  ]
},
{
  "id": "data-research-va",
  "title": "Data Entry & Web Research VA",
  "category": "Research & administration",
  "level": "Beginner",
  "minutes": 38,
  "summary": "Collect structured information from approved sources, verify it, and document where every important field came from.",
  "outcome": "A clean research spreadsheet with source notes and an exception log.",
  "skills": [
    "Data entry",
    "Source verification",
    "Spreadsheet hygiene",
    "Research notes"
  ],
  "lessons": [
    {
      "id": "data-research-method",
      "title": "Research information with traceable sources",
      "minutes": 10,
      "goal": "Find relevant information without guessing or copying unverified claims.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A research VA collects information for a defined purpose. The brief should specify the target, fields, acceptable sources, date range, and what counts as a match. Respect website terms, privacy laws, and the client’s approved sourcing policy. Do not collect sensitive personal data unless there is a lawful, authorised business need.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with a browser, Google Search, Google Sheets, and official source websites. Create columns for the research question, fact found, source title, source URL, date checked, and confidence/status. Search with specific phrases, open the original source, and record the exact page that supports the fact. Check important facts against a second reliable source when possible. Mark conflicting or missing information instead of guessing. Do not scrape private profiles, bypass logins, or collect personal contact details outside the client's approved purpose and applicable rules.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Turn the request into a list of fields. 2. Define the inclusion and exclusion rules. 3. Search approved public or client-provided sources. 4. Open the source page and verify the exact field. 5. Record the source URL and access date. 6. Mark missing or conflicting information as unknown. 7. Remove duplicates using a documented rule. 8. Submit the research with an exception list.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A client asks for 20 independent coffee shops in a city. Record business name, official website, public business contact page, location, and source URL. If a shop has no official website, mark that field “not found” rather than inventing a link.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that each row meets the inclusion rules, sources are accessible, fields are current enough for the task, and no private personal data was gathered. Do not scrape sites in violation of their terms or bypass access controls.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Build a 10-row research sample using fictional or clearly public business information. Include a source URL and a “verified on” date for every row.",
      "quiz": {
        "question": "A field cannot be verified from an approved source. What should you enter?",
        "options": [
          "Guess based on similar businesses.",
          "Mark it unknown or not found and record the search attempt.",
          "Copy a value from an unrelated website."
        ],
        "answer": 1,
        "explanation": "Traceable uncertainty is better than fabricated completeness."
      },
      "template": {
        "title": "Research source log",
        "content": "RESEARCH BRIEF: [Purpose]\nINCLUSION RULE: [What qualifies]\nEXCLUSION RULE: [What to leave out]\nFIELD: [Value] | SOURCE URL: [URL] | VERIFIED ON: [Date]\nCONFIDENCE: [Verified / conflicting / not found]\nNOTES: [Why uncertain]\nDUPLICATE RULE: [How checked]\nREVIEWER: [Name]"
      }
    },
    {
      "id": "data-spreadsheet-clean",
      "title": "Clean spreadsheets and prepare a reliable handoff",
      "minutes": 10,
      "goal": "Standardise a spreadsheet while protecting original data and explaining any unresolved rows.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Spreadsheet cleaning makes data easier to sort, filter, and review. Before editing, preserve an original copy and confirm the client’s preferred formats. Never silently delete records or change financial, health, or legal information. Use formulas only when you can test them on sample rows.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Duplicate the source file or create a versioned working copy. 2. Identify headers and one record per row. 3. Standardise dates and text formats. 4. Trim extra spaces and normalise agreed labels. 5. Check duplicates using the agreed unique key. 6. Use filters to inspect blanks and outliers. 7. Test formulas against a few manually checked rows. 8. Summarise changes and unresolved exceptions.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A contact sheet contains dates in three formats and company names with extra spaces. Standardise dates to the agreed format, trim whitespace, and keep a separate list of duplicate candidates for review rather than deleting uncertain records.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check row counts before and after, formulas, hidden rows, filters, date formats, and source preservation. Record any row you excluded and why. Do not make up missing values.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Clean a dummy spreadsheet with inconsistent date formats and duplicate candidates. Deliver a clean copy plus a change log.",
      "quiz": {
        "question": "What should you do before cleaning a client spreadsheet?",
        "options": [
          "Overwrite the only copy.",
          "Preserve the original and work in a clearly named copy.",
          "Delete rows that look unusual."
        ],
        "answer": 1,
        "explanation": "Keeping the original makes the work reversible and auditable."
      }
    }
  ]
},
{
  "id": "travel-concierge-va",
  "title": "Travel & Concierge Support VA",
  "category": "Admin & lifestyle support",
  "level": "Intermediate",
  "minutes": 40,
  "summary": "Organise travel research and itinerary details while clearly separating confirmed bookings from options and recommendations.",
  "outcome": "A traveller-ready itinerary draft with source links and confirmation statuses.",
  "skills": [
    "Travel research",
    "Itinerary planning",
    "Booking coordination",
    "Change tracking"
  ],
  "lessons": [
    {
      "id": "travel-research-itinerary",
      "title": "Build a clear travel itinerary",
      "minutes": 11,
      "goal": "Turn a traveller’s preferences into a practical itinerary with verified details.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A travel support VA researches and organises information; the traveller or authorised booker approves purchases and final arrangements. Confirm dates, names as shown on IDs, budget, mobility needs, time zones, baggage, cancellation preferences, and who is authorised to pay. Do not purchase tickets or enter payment details without explicit authority.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with Google Maps, Google Sheets, and official airline, hotel, venue, and transport websites. Build a practice itinerary with columns for date, local time, time zone, location, travel time, booking status, source link, and notes. Mark every item as OPTION, AWAITING APPROVAL, BOOKED, or CONFIRMED; never describe an option as a confirmed reservation. Check spelling of traveller names, local dates, airport codes, cancellation conditions, baggage rules, and time zones. Do not purchase tickets, enter passport details, or change a booking unless the client has approved the exact option and payment process.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Collect the travel brief. 2. Separate fixed commitments from flexible preferences. 3. Research options from official airline, hotel, venue, or transport sources. 4. Record total cost, currency, taxes/fees where visible, baggage, cancellation terms, and source date. 5. Build a route with realistic transfer buffers. 6. Mark every item as option, requested, booked, or confirmed. 7. Ask the traveller to approve before booking.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A traveller needs a two-night trip. The itinerary lists the flight as “option — not booked,” hotel as “awaiting approval,” and the confirmed meeting as “fixed.” This prevents a draft from being mistaken for a purchased reservation.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Recheck names, dates, local time zones, terminal or venue details, transfer buffers, cancellation rules, and source links. Do not label a reservation confirmed until you have a confirmation number or official confirmation message.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a sample one-day itinerary for a fictional traveller. Include a source for each option, estimated transfer buffer, and status label.",
      "quiz": {
        "question": "A flight option looks suitable but the traveller has not approved the price. What should you do?",
        "options": [
          "Buy it before the fare changes.",
          "Present the option and request approval from the authorised booker.",
          "Enter the traveller’s card details from an old email."
        ],
        "answer": 1,
        "explanation": "Travel purchases are financial commitments. A VA needs explicit authority before booking."
      },
      "template": {
        "title": "Travel itinerary brief",
        "content": "TRAVELLER: [Name as required]\nDATES / TIME ZONE: [Dates]\nORIGIN / DESTINATION: [Places]\nFIXED COMMITMENTS: [Meetings / events]\nBUDGET / CURRENCY: [Approved range]\nPREFERENCES: [Airline / hotel / accessibility]\nOPTIONS: [Source + total cost + terms]\nSTATUS: [Option / awaiting approval / booked / confirmed]\nCONFIRMATION NUMBER: [Only after confirmation]\nEMERGENCY CONTACT PROCESS: [Client-approved]"
      }
    },
    {
      "id": "travel-change-management",
      "title": "Handle itinerary changes and disruptions",
      "minutes": 9,
      "goal": "Keep the traveller informed when a booking or travel detail changes.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Changes can affect cost, timing, and other bookings. A VA should verify the change from the official provider and communicate confirmed facts separately from possible options. Do not promise refunds, rebooking rights, or compensation; refer the traveller to the provider and the authorised decision-maker.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Record what changed and when it was discovered. 2. Verify the status using the provider’s official channel. 3. Identify downstream impacts such as hotel check-in or connecting transport. 4. Prepare two or three feasible options with cost and time implications. 5. Escalate urgent choices to the traveller. 6. Update the itinerary only after approval. 7. Save the new confirmation and preserve the old version for reference.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A fictional flight is delayed by two hours. The VA checks the airline notice, notes the new arrival time, checks whether the pre-booked transfer still works, and asks the traveller whether to contact the hotel. No new booking is made without approval.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that the latest itinerary is clearly marked, old information is not presented as current, all affected reservations are rechecked, and the traveller has the correct official contact details.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Write a disruption update for a delayed train and a missed connection. Separate verified facts, options, cost implications, and the decision needed.",
      "quiz": {
        "question": "What is the safest way to communicate a possible refund?",
        "options": [
          "Guarantee the refund.",
          "State the provider’s published policy only if verified and direct the traveller to confirm eligibility with the provider.",
          "Tell the traveller to ignore the provider."
        ],
        "answer": 1,
        "explanation": "Refund eligibility depends on the booking and provider. Do not promise an outcome outside your authority."
      }
    }
  ]
},
{
  "id": "recruitment-hr-va",
  "title": "Recruitment & HR Administration VA",
  "category": "People operations",
  "level": "Intermediate",
  "minutes": 40,
  "summary": "Coordinate interview schedules and maintain candidate records with fairness, confidentiality, and clear status tracking.",
  "outcome": "A candidate pipeline tracker and interview coordination pack.",
  "skills": [
    "Candidate coordination",
    "Interview scheduling",
    "Record accuracy",
    "Confidentiality"
  ],
  "lessons": [
    {
      "id": "hr-candidate-pipeline",
      "title": "Maintain a candidate pipeline",
      "minutes": 10,
      "goal": "Keep candidate stages accurate so recruiters can see the next action for each applicant.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Recruitment administration supports scheduling and record keeping. Hiring decisions, eligibility decisions, salary offers, background checks, and legal interpretations belong to authorised HR staff. Follow the organisation’s retention, access, and equal-opportunity policies. Do not add subjective or discriminatory comments to candidate records.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with Google Sheets, Google Calendar, and an authorised shared Drive folder. Practise with fictional candidate records only. Use a simple tracker with candidate ID, role, stage, last contact, next action, interviewer, and due date. Create a calendar invitation only after the recruiter confirms the participants and time zone. Keep notes factual and job-related; do not record guesses or discriminatory comments. Restrict access to the authorised recruitment team. The VA may organise the pipeline and schedule interviews, but hiring decisions and sensitive HR advice belong to the authorised HR staff.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Use the approved applicant tracking system. 2. Confirm the candidate record and vacancy ID. 3. Update only the stage that has been confirmed by the recruiter. 4. Record the next action, owner, and due date. 5. Send only approved communications. 6. Keep interview feedback in the restricted system. 7. Escalate missing or conflicting status information.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A candidate has completed a first interview, but the recruiter has not decided whether to progress them. Keep the stage as “Interview completed — decision pending.” Do not move the candidate to “Rejected” or “Next round” based on your own opinion.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that each candidate is attached to the correct role, access is restricted, notes are factual, and status changes have an authorised source. Avoid collecting unnecessary personal information.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Build a dummy pipeline for five fictional applicants. Add role, stage, last contact date, next action, owner, and due date.",
      "quiz": {
        "question": "The interviewer has not submitted feedback. What stage should you record?",
        "options": [
          "Advance the candidate because the interview seemed positive.",
          "Keep the status as decision pending and follow up with the authorised recruiter.",
          "Reject the candidate to clear the board."
        ],
        "answer": 1,
        "explanation": "A coordinator records confirmed process status; they do not make hiring decisions."
      }
    },
    {
      "id": "hr-interview-coordination",
      "title": "Coordinate interviews professionally",
      "minutes": 10,
      "goal": "Schedule interviews with accurate time zones, clear instructions, and a smooth candidate experience.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Interview coordination requires careful handling of names, time zones, links, accessibility requests, and interviewer availability. Only share information approved for the candidate. Do not reveal internal feedback, other candidates’ details, or private interviewer calendars.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Confirm the role and interview stage. 2. Collect interviewer availability from the approved calendar. 3. Offer clear time options with time zone. 4. Confirm the candidate’s chosen slot. 5. Send the approved invite and preparation instructions. 6. Check meeting links and attendee permissions. 7. Send reminders according to policy. 8. Record attendance and any reschedule request.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A candidate in Manila and an interviewer in London need a 30-minute call. Include both time zones in the proposed times and confirm which date applies to each person. Do not assume the calendar’s displayed zone is the candidate’s zone.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check the spelling of names, date, time zone, duration, meeting link, attendees, and confidentiality of invite details. If a candidate requests an accommodation, route it through the approved HR contact rather than making assumptions.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create an interview invite for a fictional candidate and interviewer in different time zones. Include a clear subject, agenda, duration, link placeholder, and contact for rescheduling.",
      "quiz": {
        "question": "Why should an interview invite show the time zone?",
        "options": [
          "It makes the email look longer.",
          "It reduces confusion when candidate and interviewer are in different locations.",
          "It removes the need to confirm the date."
        ],
        "answer": 1,
        "explanation": "A time-zone label makes the intended meeting time unambiguous."
      }
    }
  ]
},
{
  "id": "amazon-marketplace-va",
  "title": "Marketplace & Amazon Operations VA",
  "category": "E-commerce operations",
  "level": "Intermediate",
  "minutes": 44,
  "summary": "Support marketplace catalogue and order operations through accurate listing checks, stock updates, and exception documentation.",
  "outcome": "A marketplace listing QA sheet and an order exception log.",
  "skills": [
    "Product catalogue",
    "Listing QA",
    "Inventory coordination",
    "Order exceptions"
  ],
  "lessons": [
    {
      "id": "marketplace-listing-qa",
      "title": "Prepare accurate marketplace listings",
      "minutes": 11,
      "goal": "Create or update a product listing from approved source information.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Marketplace listings affect what buyers believe they are purchasing. A VA should use client-approved product specifications and images. Do not invent materials, dimensions, compatibility, safety claims, warranties, or certifications. Category rules and marketplace policies can change, so check the current seller guidance before submitting.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start by learning product data fields in Google Sheets before touching a live seller account. Create a dummy catalogue with SKU, product title, category, approved features, dimensions, variations, image status, and missing information. A real Amazon Seller Central or other marketplace account must be accessed only with the seller's individual authorised permissions. Compare every listing field with the seller's approved source data and current marketplace policy. Save changes as drafts when possible and ask for approval before publishing. Never invent product claims, certifications, reviews, or performance figures.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Confirm the exact product and SKU. 2. Gather approved title, brand, features, dimensions, materials, and images. 3. Check required category fields. 4. Draft a readable title and bullet points using only verified facts. 5. Compare every claim to the source sheet. 6. Preview the listing on mobile. 7. Save as draft or submit for review according to your permissions.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A water bottle source sheet confirms capacity, material, and colour but does not state that it is dishwasher-safe. Do not add a dishwasher-safe claim. Mark the field as not supplied and ask the product owner.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check SKU, variation, images, spelling, prohibited claims, required disclosures, and marketplace policy. Keep a source reference for every important product attribute.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create a draft listing for a fictional product using a supplied fact sheet. Mark missing fields and explain which claims you refused to invent.",
      "quiz": {
        "question": "A product feature is not in the source sheet. What should you do?",
        "options": [
          "Add it because competitors use the same claim.",
          "Leave it out and request verified product information.",
          "Copy a claim from a customer review."
        ],
        "answer": 1,
        "explanation": "Listing details must be grounded in approved product information, not assumptions."
      },
      "template": {
        "title": "Marketplace listing QA",
        "content": "SKU: [Exact identifier]\nPRODUCT NAME: [Approved name]\nBRAND: [Verified]\nCATEGORY: [Marketplace category]\nTITLE: [Fact-based title]\nFEATURES: [Verified facts only]\nDIMENSIONS / MATERIAL: [Source]\nIMAGES: [Approved rights / quality]\nVARIATIONS: [SKU mapping checked]\nMISSING FIELDS: [Questions]\nPOLICY CHECK: [Current guidance checked]\nSTATUS: [Draft / review / approved]"
      }
    },
    {
      "id": "marketplace-orders-inventory",
      "title": "Track stock and order exceptions",
      "minutes": 10,
      "goal": "Keep order and inventory issues visible without making promises or changing stock without authority.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Marketplace operations often involve order status, stock counts, returns, and customer messages. Use the seller’s system as the source of truth. Do not promise delivery dates, approve refunds, or alter stock counts based on an unverified message.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Check the order or SKU in the approved seller system. 2. Compare the displayed status with the authorised inventory source. 3. Record the exception type. 4. Capture the order ID and relevant timestamps. 5. Follow the client’s response or escalation policy. 6. Update the tracker after the system confirms the change. 7. Send a concise status report.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A listing shows five units available, but the warehouse report shows two. Do not overwrite the marketplace quantity from an unverified screenshot. Flag the mismatch, record both sources and timestamps, and ask the inventory owner to confirm the correct stock figure.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check that order IDs are correct, customer details are not exposed in shared reports, inventory sources are current, and changes are approved. Keep exception notes factual and avoid blaming warehouse or courier staff.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Create an exception log for three fictional cases: stock mismatch, delayed dispatch, and return request. Identify the owner and next action for each.",
      "quiz": {
        "question": "Two systems show different stock counts. What is best?",
        "options": [
          "Choose the larger number to avoid lost sales.",
          "Record the discrepancy and request confirmation from the designated inventory source owner.",
          "Change both systems randomly."
        ],
        "answer": 1,
        "explanation": "Inventory discrepancies need a verified source of truth and authorised correction."
      }
    }
  ]
},
{
  "id": "ai-research-workflows",
  "title": "AI Research & Workflow Assistant",
  "category": "Emerging VA specialisations",
  "level": "Intermediate",
  "minutes": 40,
  "summary": "Use AI tools as supervised assistants for drafting and organisation while verifying facts, protecting data, and documenting human review.",
  "outcome": "A safe AI-assisted workflow with a verification log and reusable prompt brief.",
  "skills": [
    "Prompt design",
    "Fact verification",
    "Data minimisation",
    "Human review"
  ],
  "lessons": [
    {
      "id": "ai-prompt-workflow",
      "title": "Write a useful task prompt",
      "minutes": 10,
      "goal": "Give an AI tool enough context to draft a useful first version without exposing private information.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "AI can help organise ideas, draft outlines, classify non-sensitive text, and produce first-pass summaries. It can also make up facts, misread context, or expose data if you paste confidential material into an unapproved service. Follow the client’s AI policy. Use synthetic or anonymised examples for practice.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Start with an AI tool approved by the client, plus Google Docs and Sheets. Practise using public or fictional information only. Write one clear task prompt that states the goal, allowed sources, required format, and what the tool must not assume. Ask the AI to separate facts from suggestions and include source links when research is involved. Verify each important claim in the original source, check dates and numbers, and mark anything you cannot confirm. Never upload confidential client files, passwords, private customer records, or regulated information unless the client has explicitly approved the tool and its data terms.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. State the role the tool should play. 2. Describe the task and intended audience. 3. Provide only the minimum approved context. 4. Specify the format and length. 5. List what the tool must not invent. 6. Ask it to flag missing information. 7. Review the output against the source material before delivery.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "Prompt: “Turn these five fictional support tickets into a table with issue, urgency, and next action. Do not infer customer identity or promise a refund. Mark any missing facts as unknown.” The human checks each row against the original tickets.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Never paste passwords, private customer records, health information, payment data, or confidential client material into an AI service unless the client has explicitly approved the tool and data handling. Verify names, numbers, dates, quotations, and source claims.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Write a prompt that turns ten fictional notes into a weekly task summary. Require a table, a missing-information column, and no invented owners or due dates.",
      "quiz": {
        "question": "An AI summary invents a due date that was not in the notes. What should you do?",
        "options": [
          "Keep it because the AI is usually correct.",
          "Remove the invented date and mark the due date as unknown until confirmed.",
          "Send it without checking."
        ],
        "answer": 1,
        "explanation": "AI output is a draft. Human verification is required for factual details."
      }
    },
    {
      "id": "ai-output-verification",
      "title": "Verify AI output before client delivery",
      "minutes": 10,
      "goal": "Check AI-generated drafts for accuracy, source support, privacy, and tone.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "The VA remains responsible for the quality of work they hand over. A polished sentence is not proof that it is true. Compare each factual statement to the source and mark anything that cannot be confirmed. Do not present generated content as expert legal, medical, financial, or safety advice.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Identify every factual claim in the draft. 2. Match each claim to an approved source. 3. Check names, numbers, dates, quotes, and links. 4. Remove unsupported claims. 5. Review tone and possible bias. 6. Check whether private information was included. 7. Record the human reviewer and the changes made. 8. Send the final draft for client approval if required.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "AI drafts a company profile and says the business was founded in 2012. The company website does not show a founding year. Remove the date or mark it as unverified; do not search a random forum and treat it as confirmed.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Check for hallucinated citations, fabricated statistics, private data, bias, and claims outside your role. Keep a short verification note for work where accuracy matters.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Review a fictional AI-generated company summary containing three planted errors. Identify each unsupported claim and rewrite the summary using only verified facts.",
      "quiz": {
        "question": "What is the correct status of an AI-generated statement with no source?",
        "options": [
          "Verified fact.",
          "Unverified claim that must be removed, checked, or clearly labelled.",
          "Client-approved fact by default."
        ],
        "answer": 1,
        "explanation": "AI output does not become reliable just because it sounds confident."
      }
    }
  ]
},
{
  "id": "first-client-roadmap",
  "title": "First Client Sprint: Offer, Portfolio & Applications",
  "category": "Career readiness",
  "level": "Beginner",
  "minutes": 60,
  "summary": "A follow-on path after Start Here. Turn your chosen niche into a clear service offer, build two honest work samples, and create a focused weekly application routine.",
  "outcome": "A focused service offer, two honest work samples, a targeted application routine, and a discovery-call plan.",
  "skills": [
    "Beginner orientation",
    "Niche selection",
    "Portfolio proof",
    "Client acquisition",
    "Interview readiness"
  ],
  "lessons": [
    {
      "id": "first-client-start",
      "title": "Turn your chosen niche into a clear service offer",
      "minutes": 12,
      "goal": "Describe one specific service, the client problem it helps solve, and the output you can reliably deliver.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A Virtual Assistant supports a person or business remotely with agreed tasks. The title is broad; clients usually hire for a result such as a tidy inbox, accurate product catalogue, organised calendar, customer support queue, or content schedule. You do not need to offer every service. Start with one task you can learn, practise, and explain clearly.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Set up your starter tools",
          "body": "Set up a simple starter toolkit: Google Docs for your service offer and application drafts, Google Sheets for a job/application tracker, Canva Free for a clean portfolio cover or simple sample, and Trello or Notion Free for your weekly learning tasks. Create folders named 01_LEARNING, 02_PRACTICE_SAMPLES, 03_PORTFOLIO, and 04_APPLICATIONS. Choose one niche first. Do not pay for premium tools before you know which client tasks require them. When you look for work, use reputable job boards or professional networks, read the full post, verify the employer, and never pay an upfront fee to get hired.",
          "bullets": [
            "Begin with a free plan or a safe practice workspace where possible.",
            "Use fictional data while learning; never experiment in a live client account.",
            "Check current plan limits and ask before using a paid feature or changing live content."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. List tasks you already do reliably. 2. Match them to common business needs. 3. Pick one service with a clear output. 4. Read three real job posts to learn the language clients use. 5. Identify the tools mentioned most often. 6. Choose one tool to practise. 7. Write what is inside and outside your service. 8. Ask a trusted reviewer to check whether your offer is understandable.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A beginner who enjoys organising may start with calendar and inbox support. A first offer could be “I organise meeting requests, maintain a follow-up list, and prepare a weekly calendar brief.” It is more useful than saying “I can do all admin tasks.”",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Do not claim years of experience or mastery you do not have. Do not offer regulated services or high-risk decisions without the appropriate qualifications. If a job post requests tasks you cannot perform, mark the gap and make a learning plan.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Choose one niche and write a one-sentence service offer. Add three specific deliverables, the tools you have genuinely practised, and two boundaries.",
      "quiz": {
        "question": "Why is one focused beginner service usually stronger than offering everything?",
        "options": [
          "It guarantees a client.",
          "It makes the skill, deliverables, and proof easier for a client to evaluate.",
          "It means you never need to learn anything else."
        ],
        "answer": 1,
        "explanation": "A focused offer is easier to practise, demonstrate, and match to a client’s problem."
      },
      "template": {
        "title": "Beginner service selector",
        "content": "TASKS I ENJOY: [List]\nTRANSFERABLE SKILLS: [List]\nSERVICE I WILL PRACTISE: [One service]\nIDEAL CLIENT TYPE: [Specific audience]\nDELIVERABLE 1: [Output]\nDELIVERABLE 2: [Output]\nDELIVERABLE 3: [Output]\nTOOLS I HAVE PRACTISED: [Honest list]\nWHAT I WILL NOT CLAIM / DO: [Boundaries]\nNEXT SKILL TO LEARN: [One skill]"
      }
    },
    {
      "id": "first-client-build-proof",
      "title": "Build two honest work samples",
      "minutes": 12,
      "goal": "Create portfolio proof even when you have not had a paying client yet.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "A portfolio does not need fake clients. A clearly labelled practice project can demonstrate how you understand a brief, perform a workflow, check quality, and hand over work. Choose a fictional business and create a realistic scenario. Never invent testimonials, results, or paid-client history.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Write a short fictional client brief. 2. Define the output and acceptance criteria. 3. Gather sample data that contains no real personal information. 4. Complete the task using a tool you can access. 5. Check the output with a checklist. 6. Capture clean screenshots. 7. Write a case study explaining your role and process. 8. Label it as a self-initiated concept or practice sample. 9. Create a shareable view-only link.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "For inbox support, create a fictional inbox with 12 sample messages. Sort them into Action, Waiting, Reference, and Escalate. Draft two replies for approval, write a handoff note, and show a screenshot of the final labels. This demonstrates process without pretending a real client hired you.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Remove private data, use dummy names, verify share permissions, and state that the result was not measured if you have no real performance data. A sample should show your actual skill, not just a decorative mock-up.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Complete two samples for your chosen niche. For each, include brief, steps, final output, quality checks, and a short reflection.",
      "quiz": {
        "question": "How should a practice portfolio project be described?",
        "options": [
          "As paid work for an unnamed client.",
          "As a self-initiated concept or practice sample.",
          "As a testimonial."
        ],
        "answer": 1,
        "explanation": "Transparent labels make the portfolio credible and allow clients to judge your work fairly."
      }
    },
    {
      "id": "first-client-find-apply",
      "title": "Find opportunities and apply professionally",
      "minutes": 12,
      "goal": "Create a simple weekly client-search routine that favours relevant opportunities over spam.",
      "sections": [
        {
          "heading": "Start with the job and the boundary",
          "body": "Getting a client is not guaranteed by completing a course. Your job is to identify suitable opportunities, show relevant proof, communicate clearly, and follow up respectfully. Avoid jobs that demand upfront fees, personal bank transfers, gift cards, one-time passcodes, or suspicious identity documents. Verify the employer independently.",
          "bullets": [
            "Confirm the requested outcome before opening a tool.",
            "Use only client-approved accounts, files, and instructions.",
            "Write down anything that needs client approval instead of guessing."
          ]
        },
        {
          "heading": "Follow this beginner workflow",
          "body": "1. Choose two or three places where your target clients actually post work. 2. Search using the service name and common task wording. 3. Read the whole post and identify the top three outcomes. 4. Match each outcome to real experience or a labelled sample. 5. Write a short tailored application. 6. Track the date, source, role, and next action. 7. Follow up once if permitted and reasonable. 8. Review which messages get useful replies and improve the next application.",
          "bullets": [
            "Step 1 — collect the brief and required inputs.",
            "Step 2 — create a small checklist before working.",
            "Step 3 — complete the task in a draft or test area first.",
            "Step 4 — check the result against the brief.",
            "Step 5 — save the output and send a clear handoff."
          ]
        },
        {
          "heading": "Worked example",
          "body": "A job post asks for product listing updates and order exception tracking. Your application should link to a product-listing practice sample and explain the quality checks you used. Do not send a generic “I can do anything” message.",
          "bullets": [
            "Input: the information the client supplied.",
            "Action: the exact work you performed.",
            "Output: the file, record, message, or report the client can review."
          ]
        },
        {
          "heading": "Quality, privacy, and handoff checks",
          "body": "Respect platform rules and opt-outs. Do not mass-message people, scrape private contact data, or promise results you cannot control. Keep an accurate record of every application and follow-up.",
          "bullets": [
            "Check names, dates, links, spelling, totals, and file permissions.",
            "Remove dummy data and private details from portfolio samples.",
            "Escalate legal, medical, financial, security, or policy decisions to an authorised person."
          ]
        }
      ],
      "exercise": "Find three suitable sample job posts. For each, record the required outcome, matching proof, one skill gap, and a tailored opening sentence.",
      "quiz": {
        "question": "What should you do when a job post does not match your current skills?",
        "options": [
          "Claim you can do it and learn after being hired.",
          "Be honest, identify the gap, and decide whether it is safe and realistic to apply.",
          "Copy another applicant’s portfolio."
        ],
        "answer": 1,
        "explanation": "Honest fit assessment protects both the applicant and the client."
      }
    }
  ]
}
];

const EXTRA_CORE_TOOL_SETUP: Record<string, LessonSection> = {
  "google-workspace": { heading: "Set up your starter tools", body: "Use a free Google account to practise Drive, Docs, Sheets, Gmail, and Calendar. Create a practice folder and subfolders, then share one dummy document with view-only access to a second test account. In Sheets, freeze the header row and practise sorting a small sample table. In Gmail, create one label and filter for fictional messages. In Calendar, add a test event with the correct time zone. Never share a real client folder publicly or change permissions without approval.", bullets: ["Use fictional files and a second test account.", "Check link permissions before sharing.", "Record the folder owner and handoff location."] },
  "remote-communication": { heading: "Set up your starter tools", body: "Practise with Gmail or Outlook, Google Docs, and the chat or project tool your client already uses. Before sending a message, write the purpose, the action needed, and the deadline. Use a shared document for longer handoffs and a task board for follow-up items. Add the time zone whenever a deadline or meeting time could be misunderstood. Do not copy private client messages into public AI tools or personal accounts.", bullets: ["Draft a concise status update.", "Create a handoff note with completed work and blockers.", "Check names, links, dates, and time zones before sending."] },
  "portfolio-proof": { heading: "Set up your starter tools", body: "Start with Google Drive or another cloud folder you control, Google Docs for case-study text, and Canva Free for a simple cover page. Create one folder per practice project and include the brief, working file, final output, and a short reflection. Label every sample as SELF-INITIATED PRACTICE or CONCEPT PROJECT when it was not paid client work. Use dummy data and remove personal details. Share view-only links unless an editable file is specifically requested.", bullets: ["Prepare one practice project folder.", "Add the brief, output, and quality checklist.", "Label the work honestly and test the share link."] },
  "job-search": { heading: "Set up your starter tools", body: "Use a professional email address, a clean resume document, a portfolio folder, and a Google Sheets application tracker. Search reputable job boards and professional networks, but read each listing carefully and verify the employer outside the job post. Track the role, source URL, date applied, relevant sample, follow-up date, and status. Never pay an upfront fee to receive a job, share one-time passwords, or move money for a recruiter. Check the platform's current rules before messaging or applying.", bullets: ["Set up an application tracker.", "Save the original job post and company website.", "Tailor each application to one real requirement."] },
  "client-discovery": { heading: "Set up your starter tools", body: "Practise discovery calls using Google Meet or Zoom, Google Calendar, and a one-page question sheet in Docs. Before a real call, confirm the time zone, meeting link, attendees, and purpose. During the call, write down the client's desired result, recurring task volume, tools, deadlines, approval boundaries, and first deliverable. Afterward, send a short summary for the client to confirm. Do not record a call unless everyone has agreed and the client's policy allows it.", bullets: ["Prepare five questions before the call.", "Confirm the meeting time zone and link.", "Send a written summary and wait for scope confirmation."] },
};

for (const track of EXTRA_TRACKS) {
  const setup = EXTRA_CORE_TOOL_SETUP[track.id];
  if (setup && track.lessons[0]) track.lessons[0].sections.splice(1, 0, setup);
}

export const EXTRA_TOOLKIT: ToolkitItem[] = [
  { id: "application-tracker", category: "Career readiness", title: "VA job application tracker", description: "Track targeted applications, follow-ups, interview stages, and next actions.", content: "COMPANY | ROLE | SOURCE | DATE APPLIED | MATCHING EVIDENCE | FOLLOW-UP DATE | STATUS | NEXT ACTION | NOTES\n[Company] | [Role] | [Source URL] | [Date] | [Experience / sample] | [Date] | [Applied / Replied / Interview / Closed] | [Action] | [Notes]\n\nSAFETY CHECK\n[ ] Employer independently verified\n[ ] No upfront job fee requested\n[ ] No request to move money or share one-time passcodes\n[ ] Sensitive documents shared only through a verified process" },
  { id: "discovery-agenda", category: "Client management", title: "15-minute discovery call agenda", description: "A focused agenda to understand the workflow before proposing a service.", content: "DISCOVERY CALL — [CLIENT / DATE / TIME ZONE]\n1. Introductions and call goal — 2 min\n2. Current workflow and pain points — 4 min\n3. Volume, tools, deadlines, and constraints — 3 min\n4. Desired outcome and success measures — 3 min\n5. Scope boundaries, approvals, and next step — 3 min\n\nQUESTIONS\n• What takes the most time?\n• What happens when this task is delayed?\n• What does a successful result look like?\n• Which actions require approval?\n• What should happen first?" },
  { id: "proposal-scope-template", category: "Freelance business", title: "Proposal and scope of work", description: "Define deliverables, exclusions, client dependencies, and commercial placeholders.", content: "PROPOSAL: [Service]\nCLIENT: [Name]\nBUSINESS NEED: [Problem / desired outcome]\nINCLUDED DELIVERABLES\n1. [Output + frequency + quality standard]\n2. [Output + frequency + quality standard]\n3. [Output + frequency + quality standard]\nEXCLUSIONS: [Out-of-scope tasks]\nCLIENT DEPENDENCIES: [Access / approvals / materials]\nSCHEDULE & TIME ZONE: [Agreed hours]\nCOMMUNICATION: [Channel / update cadence]\nREVIEW: [Review rounds / approval process]\nCOMMERCIAL TERMS: [Agreed fee / currency / billing schedule]\nCHANGE PROCESS: [How additional work is approved]\nNEXT STEP: [Approval / agreement / kickoff]" },
  { id: "portfolio-case-study-template", category: "Career readiness", title: "Portfolio case study outline", description: "Show the brief, process, deliverable, and quality checks without inventing client results.", content: "PROJECT: [Name]\nLABEL: [Self-initiated concept / practice sample / client work with permission]\nCONTEXT: [Business type and scenario]\nOBJECTIVE: [What needed to be achieved]\nMY ROLE: [What I personally did]\nPROCESS: [Steps and tools genuinely used]\nDELIVERABLE: [Link / screenshot]\nQUALITY CHECKS: [Checks performed]\nRESULT: [Measured result only, or 'not measured']\nREFLECTION: [What I would improve next]" },
  { id: "client-handoff", category: "Operations", title: "Client handover and closeout", description: "Close a project cleanly with final links, open items, access review, and ownership.", content: "PROJECT: [Name]\nCLOSEOUT DATE: [Date]\nFINAL DELIVERABLES: [Links / locations]\nCOMPLETED SCOPE: [Agreed outputs]\nOPEN ITEMS: [Task / owner / due date]\nCLIENT DECISIONS: [Any pending approval]\nACCESS REVIEW: [Retain / remove / transfer, per client instruction]\nDOCUMENTATION: [SOP / notes / version]\nHANDOVER OWNER: [Name]\nNEXT CHECK-IN: [Date / if agreed]\nCLIENT CONFIRMATION: [Received / pending]" }
  ,
{
  "id": "canva-design-brief",
  "category": "Creative services",
  "title": "Canva design brief",
  "description": "Collect approved content and design requirements before creating graphics.",
  "content": "CLIENT / BRAND: [Name]\nPURPOSE: [Goal]\nAUDIENCE: [Who will view it?]\nPLATFORM / SIZE: [Dimensions]\nAPPROVED COPY: [Exact text]\nBRAND ASSETS: [Logo / colours / fonts]\nIMAGES: [Approved source]\nMUST INCLUDE: [Offer / date / CTA]\nMUST AVOID: [Unapproved claims]\nAPPROVER: [Name]\nDELIVERY: [Editable file + export]"
},
{
  "id": "video-edit-handoff",
  "category": "Creative services",
  "title": "Short-form video edit handoff",
  "description": "Record source clips, edit decisions, captions, and export checks.",
  "content": "PROJECT: [Name]\nFORMAT / LENGTH: [9:16 / seconds]\nSOURCE CLIPS: [Links]\nHOOK: [Opening]\nKEY POINTS: [List]\nCAPTIONS REVIEWED: [Yes / no]\nAUDIO APPROVED: [Yes / no]\nEXPORT SETTINGS: [Resolution / file type]\nQA: [Sync / spelling / safe margins / audio]\nFINAL FILE: [Link]\nREVISION NOTES: [List]"
},
{
  "id": "podcast-publish-checklist",
  "category": "Content operations",
  "title": "Podcast & YouTube publishing checklist",
  "description": "Prepare episode assets and metadata for creator approval.",
  "content": "EPISODE: [Number / title]\nFINAL MASTER: [Link]\nTHUMBNAIL: [Approved file]\nTITLE / DESCRIPTION: [Approved]\nTIMESTAMPS: [Verified against final edit]\nGUEST NAME: [Verified]\nLINKS: [Tested]\nCAPTIONS: [Reviewed]\nMUSIC / IMAGE PERMISSIONS: [Checked]\nSCHEDULE: [Date / time zone]\nFINAL APPROVAL: [Name / status]"
},
{
  "id": "crm-cleanup-log",
  "category": "Marketing operations",
  "title": "CRM cleanup log",
  "description": "Document data-cleaning rules, changes, and exceptions.",
  "content": "SOURCE: [System / export]\nWORKING COPY: [File]\nFIELDS CLEANED: [List]\nDUPLICATE RULE: [Unique key]\nRECORDS REVIEWED: [Count]\nRECORDS CHANGED: [Count]\nRECORDS MERGED: [Only approved]\nEXCEPTIONS: [Rows / reason]\nCONSENT FLAGS: [Preserved / checked]\nREVIEWER: [Name]\nDATE: [Date]"
},
{
  "id": "wordpress-qa",
  "category": "Website operations",
  "title": "Website content QA checklist",
  "description": "Check an approved content update before handoff.",
  "content": "PAGE URL: [URL]\nCHANGE REQUEST: [Exact change]\nSTAGING OR LIVE: [Confirmed]\nDESKTOP: [Checked]\nMOBILE: [Checked]\nTEXT / LINKS: [Checked]\nIMAGES / ALT TEXT: [Checked]\nCTA / FORM: [Tested with dummy data]\nACCESSIBILITY: [Basic check]\nSCREENSHOTS: [Links]\nISSUES: [Repro steps]\nAPPROVAL: [Status]"
},
{
  "id": "course-learner-ticket",
  "category": "Community & education",
  "title": "Learner support ticket",
  "description": "Resolve learner access questions with privacy and escalation controls.",
  "content": "TICKET ID: [ID]\nLEARNER VERIFICATION: [Approved method]\nCOURSE / LESSON: [Name]\nISSUE: [Neutral description]\nCHECKS PERFORMED: [Access / status / help article]\nRESPONSE SENT: [Summary]\nESCALATION: [Role / reason]\nNEXT UPDATE: [Date / time zone]\nCLOSED WHEN: [Learner can continue / owner confirms]"
},
{
  "id": "research-source-log",
  "category": "Research & administration",
  "title": "Research source log",
  "description": "Keep each researched fact traceable to an approved source.",
  "content": "BRIEF: [Purpose]\nINCLUSION RULE: [What qualifies]\nEXCLUSION RULE: [What to omit]\nFIELD: [Value]\nSOURCE URL: [URL]\nVERIFIED ON: [Date]\nCONFIDENCE: [Verified / conflicting / not found]\nNOTES: [Uncertainty]\nDUPLICATE CHECK: [Rule]"
},
{
  "id": "travel-itinerary",
  "category": "Admin & lifestyle support",
  "title": "Travel itinerary brief",
  "description": "Separate confirmed bookings from options awaiting approval.",
  "content": "TRAVELLER: [Name]\nDATES / TIME ZONE: [Dates]\nORIGIN / DESTINATION: [Places]\nFIXED COMMITMENTS: [List]\nBUDGET / CURRENCY: [Approved range]\nOPTIONS: [Source + cost + terms]\nSTATUS: [Option / awaiting approval / booked / confirmed]\nCONFIRMATION NUMBER: [Only when confirmed]\nCHANGE LOG: [Date / update]"
},
{
  "id": "candidate-pipeline",
  "category": "People operations",
  "title": "Candidate pipeline tracker",
  "description": "Track recruitment stages without making hiring decisions.",
  "content": "CANDIDATE ID | ROLE ID | STAGE | LAST CONTACT | NEXT ACTION | OWNER | DUE DATE | STATUS NOTE\n[ID] | [Role] | [Confirmed stage] | [Date] | [Action] | [Recruiter] | [Date] | [Factual note]\n\nDo not add discriminatory or speculative notes. Restrict access to authorised recruitment staff."
},
{
  "id": "marketplace-listing-qa-template",
  "category": "E-commerce operations",
  "title": "Marketplace listing QA",
  "description": "Check product listing fields against approved source facts.",
  "content": "SKU: [Exact ID]\nPRODUCT NAME: [Approved]\nBRAND / CATEGORY: [Verified]\nTITLE: [Fact-based]\nFEATURES: [Verified facts only]\nDIMENSIONS / MATERIAL: [Source]\nIMAGES: [Approved]\nVARIATIONS: [SKU mapping]\nMISSING FIELDS: [Questions]\nPOLICY CHECK: [Current guidance]\nSTATUS: [Draft / review / approved]"
},
{
  "id": "first-client-weekly-plan",
  "category": "Start here",
  "title": "First-client weekly action plan",
  "description": "Track small, repeatable actions toward a first client without promising a guaranteed result.",
  "content": "WEEK: [Number]\nSKILL PRACTISED: [One skill]\nSAMPLE OUTPUT: [Link]\nJOB POSTS REVIEWED: [Count]\nTAILORED APPLICATIONS: [Count]\nFOLLOW-UPS DUE: [List]\nDISCOVERY PRACTICE: [Completed / not yet]\nSCAM / FIT CHECK: [Completed]\nLESSON LEARNED: [One insight]\nNEXT WEEK PRIORITY: [One action]"
}
];
