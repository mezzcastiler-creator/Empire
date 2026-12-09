import type { AcademyLesson, AcademyTrack, LessonSection } from "./catalog";

type Quiz = AcademyLesson["quiz"];
interface LessonInput {
  id: string;
  title: string;
  minutes: number;
  goal: string;
  sections: LessonSection[];
  exercise: string;
  quiz: Quiz;
  tools: string[];
  setupSteps: string[];
  deliverable: string;
  qualityChecks: string[];
  template?: AcademyLesson["template"];
}
const lesson = (input: LessonInput): AcademyLesson => input;

const lessons: AcademyLesson[] = [
  lesson({
    id: "zero-what-is-va", title: "What a Virtual Assistant actually does", minutes: 9,
    goal: "Understand what clients hire a VA to do, what the job is not, and what beginners can realistically offer.",
    sections: [
      { heading: "Start with a simple definition", body: "A Virtual Assistant (VA) is a remote worker who helps a person or business complete agreed tasks using a computer, internet connection, and online tools. A VA does not need to know every tool. A good VA understands a task, follows the client's process, checks the work, and communicates clearly.", bullets: ["Administrative support: organise email, files, calendars, and documents.", "Customer support: organise customer questions and prepare replies using approved policies.", "Creative support: prepare graphics, captions, short videos, or content calendars.", "Business support: update spreadsheets, research public information, or track project tasks."] },
      { heading: "Understand what clients pay for", body: "Clients are not paying you just to click buttons. They are paying for a reliable result: fewer missed messages, organised information, accurate records, consistent content, or a task completed on time. Before accepting a task, understand the result the client expects.", bullets: ["Ask what needs to be finished.", "Ask when it is due and how success will be checked.", "Ask which decisions you may make and which need approval.", "Never promise a result you cannot control or guarantee that training alone will get you hired."] },
      { heading: "Know your boundaries", body: "A beginner should not pretend to be an accountant, lawyer, doctor, cybersecurity expert, or senior marketer. Some tasks involve private or regulated information. Only handle them when you are trained, authorised, and using the client's approved systems. When unsure, pause and ask." }
    ],
    exercise: "Write a short explanation in your own words: what is a VA, what type of business could you help, and what is one task you would like to learn first?",
    quiz: { question: "What is the most important thing a client expects from a VA?", options: ["To know every online tool already.", "To deliver the agreed task reliably, accurately, and with clear communication.", "To make every business decision for the client."], answer: 1, explanation: "A VA supports agreed work. Reliability, accuracy, communication, and respecting authority matter more than pretending to know everything." },
    tools: ["A notebook or Google Docs for your learning notes", "A browser and internet connection"],
    setupSteps: ["Read the four VA service examples above.", "Choose one business type you understand, such as an online shop, coach, property agent, or small local business.", "Write down three tasks that business might need help with.", "Circle one task you are willing to practise."],
    deliverable: "A one-paragraph explanation of the VA role and your first learning goal.",
    qualityChecks: ["I can explain what a VA does in simple words.", "I named a real business type, not just 'any client'.", "I chose one task to practise first."]
  }),
  lesson({
    id: "zero-choose-niche", title: "Choose your first VA niche", minutes: 10,
    goal: "Choose one starting service based on your interests, strengths, and the kind of tasks you can practise.",
    sections: [
      { heading: "You do not need to choose forever", body: "A niche is the type of work you want to learn and offer first. It helps clients understand what you can do. You can change or add a niche later. For your first month, choose one main direction so your practice is focused.", bullets: ["Organised and detail-focused? Try admin, data entry, project coordination, or e-commerce support.", "Patient and comfortable writing? Try customer support or inbox assistance.", "Enjoy visual work? Try Canva design or short-form video editing.", "Enjoy researching and communicating? Try lead research or appointment-setting support."] },
      { heading: "Use a three-question check", body: "Choose a task you can practise with sample data, a tool you can access, and a result you can show. Do not choose a niche only because someone online says it pays a lot. Real work includes revisions, deadlines, privacy rules, and communication.", bullets: ["Would I enjoy repeating this task several times a week?", "Can I practise it without using a real client's private information?", "Can I create a sample that proves what I learned?"] }
    ],
    exercise: "Choose one niche. Write why it interests you, three tasks it includes, and one skill you need to learn before offering it.",
    quiz: { question: "What is a sensible way for a complete beginner to choose a niche?", options: ["Choose the highest advertised salary without checking the work.", "Choose one task they can practise, understand, and show honestly.", "Offer ten unrelated services immediately."], answer: 1, explanation: "A focused starting service makes it easier to practise, build proof, and explain your value." },
    tools: ["Google Docs or a notebook", "The VA Academy learning-path library"],
    setupSteps: ["Open the Learning Paths list.", "Pick one Beginner path that matches your interests.", "Read its skills and starter-tool list.", "Write down the first practice output you want to create."],
    deliverable: "A one-page niche decision note with one primary service and one backup option.",
    qualityChecks: ["I selected one primary niche.", "I can name three tasks in that niche.", "I know which learning path to open next."]
  }),
  lesson({
    id: "zero-workspace-ready", title: "Prepare your device and workspace", minutes: 9,
    goal: "Check the equipment, connection, and working conditions needed before applying for remote work.",
    sections: [
      { heading: "What you need to start learning", body: "A laptop or desktop computer is strongly recommended for most VA work because clients may need spreadsheets, multiple browser tabs, file handling, design tools, and video calls. A phone is useful for reading lessons, messaging, and simple practice, but it may not be enough for every paid task. Be honest about your equipment when applying.", bullets: ["A reliable laptop or desktop with an updated browser.", "Stable internet and a backup connection if possible.", "A working headset or earphones with a microphone.", "A quiet, reasonably private place for calls.", "A charger and a simple backup plan for power or connection interruptions."] },
      { heading: "Test your setup", body: "Before a client call, check your microphone, speaker, camera if required, internet connection, browser permissions, and meeting link. Keep your device charged. Close unrelated tabs and silence notifications when appropriate.", bullets: ["Open a sample video or meeting test page.", "Record a short voice note and listen to it.", "Check that your microphone is not muted.", "Know how to tell a client if your connection fails."] }
    ],
    exercise: "Make a device-readiness checklist. Mark what you already have and write a practical plan for anything missing. Do not buy expensive equipment before you know what your target tasks require.",
    quiz: { question: "Can a smartphone replace a laptop for every VA niche?", options: ["Yes, every professional VA task works equally well on a phone.", "No. A phone can support learning and simple tasks, but many client workflows need a computer.", "No one can start learning without a gaming computer."], answer: 1, explanation: "A phone is useful, but spreadsheets, file handling, design, and multiple work tools are often easier or required on a computer." },
    tools: ["Your phone or computer", "Headset or earphones", "A speed-test website", "A quiet place to practise"],
    setupSteps: ["Check your device can open several browser tabs.", "Check your internet and identify a backup connection if available.", "Test your microphone and speakers.", "Create a simple folder for Academy practice files.", "Write your actual available working hours and time zone."],
    deliverable: "A completed device and work-readiness checklist.",
    qualityChecks: ["I know which device I will use for client tasks.", "I have tested audio and internet.", "I know my available hours and time zone."]
  }),
  lesson({
    id: "zero-professional-email", title: "Create a professional email and secure accounts", minutes: 10,
    goal: "Set up a professional contact email and protect your online accounts from common security risks.",
    sections: [
      { heading: "Create a simple professional identity", body: "Use an email address that is easy to read and recognisably yours. Avoid joke names, confusing strings, or an address that looks temporary. Use the same professional name on your resume and portfolio. You do not need to buy a domain to begin.", bullets: ["Use a name-based address where available.", "Add a clear display name.", "Write a short, polite email signature.", "Check spelling before sending applications."] },
      { heading: "Protect your accounts", body: "Use a unique password for every important account. Turn on two-step verification when available. A password manager can help you create and store strong passwords. Never send a password, one-time passcode, recovery code, or full payment-card details to a client or recruiter.", bullets: ["Use a unique password, not the same password everywhere.", "Enable two-step verification.", "Save recovery methods safely.", "Do not install unknown remote-access apps because a recruiter asks you to."] }
    ],
    exercise: "Create or review a professional email account. Draft a signature with your name, your chosen starting service, and your time zone. Do not paste your password into the Academy.",
    quiz: { question: "A recruiter asks you to send the six-digit code that just arrived on your phone. What should you do?", options: ["Send it so the recruiter can verify you.", "Do not share it. A one-time code is private and can give access to your account.", "Post it in the job application."], answer: 1, explanation: "One-time codes and recovery codes are private. Legitimate hiring should not require you to disclose them." },
    tools: ["Gmail or another reputable email provider", "A password manager", "Two-step verification"],
    setupSteps: ["Create or choose a professional email address.", "Set your display name and a clear signature.", "Create a unique password.", "Turn on two-step verification.", "Add a recovery email or phone that you control."],
    deliverable: "A professional email signature and a short account-security checklist.",
    qualityChecks: ["My email address looks professional.", "I use a unique password.", "I know never to share OTPs or recovery codes."]
  }),
  lesson({
    id: "zero-free-tools", title: "Set up your free beginner tool kit", minutes: 12,
    goal: "Create a small set of accounts you can use for practice without paying for a large software bundle.",
    sections: [
      { heading: "Start with the basics", body: "You do not need twenty apps. Start with one email account and a small work kit. Google Drive stores files; Docs creates written documents; Sheets organises information; Calendar manages time; and Meet supports video calls. Use dummy information for practice. Free account features and storage limits can change, so check the current plan before relying on a feature.", bullets: ["Gmail: professional email and client communication.", "Google Drive: folders and file sharing.", "Google Docs: notes, SOPs, proposals, and reports.", "Google Sheets: task trackers, content calendars, and records.", "Google Calendar and Meet: schedules and online meetings."] },
      { heading: "Add only the tools for your niche", body: "Canva has a free option for simple visual samples. Trello or Notion can help you organise tasks. CapCut can help you practise basic video editing. A client may use a different tool, such as a CRM or helpdesk. Learn the workflow first; then learn the client's approved system. Do not subscribe to paid tools just to look professional.", bullets: ["Canva: practise layouts and simple social graphics.", "Trello: practise boards, lists, cards, and due dates.", "CapCut: practise trimming clips and adding captions.", "Client tools: use only the accounts and access the client authorises."] }
    ],
    exercise: "Create a Drive folder called VA Practice. Inside it create folders named 01-Lessons, 02-Practice, 03-Portfolio, and 04-Applications. Create a Google Doc listing the tools you installed or opened.",
    quiz: { question: "What is the best first tool strategy for a beginner?", options: ["Subscribe to as many paid apps as possible.", "Learn a small free starter kit and add niche tools only when a task needs them.", "Create accounts on every tool without learning any of them."], answer: 1, explanation: "A small, well-practised tool kit is easier to manage and avoids unnecessary spending." },
    tools: ["Gmail", "Google Drive, Docs, Sheets, Calendar", "Google Meet", "Canva Free", "Trello or Notion (optional)", "CapCut (only for video niches)"],
    setupSteps: ["Open or create your Google account.", "Open Drive and create your VA Practice folder.", "Create one Doc and one Sheet inside the correct folders.", "Open Calendar and set your time zone.", "Choose one optional niche tool; do not sign up for every app at once."],
    deliverable: "A tidy VA Practice Drive folder and a one-page tool list explaining what each app is for.",
    qualityChecks: ["I can find my practice files quickly.", "I know what each starter tool does.", "I used dummy data only."]
  }),
  lesson({
    id: "zero-digital-basics", title: "Learn everyday computer and file skills", minutes: 12,
    goal: "Practise the basic actions that appear in almost every remote support role.",
    sections: [
      { heading: "Learn the file workflow", body: "A client may send a document, spreadsheet, image, or PDF. You need to know how to download it, find it, rename it, move it to the right folder, edit a copy when appropriate, and share the final version safely. Never overwrite an original file unless the client has asked you to.", bullets: ["Download a practice file and find it in Downloads.", "Rename it clearly, for example Sample_Client-List_2026-12-09_v01.", "Move it to the correct project folder.", "Save a new version after important changes.", "Share only with the people who need access."] },
      { heading: "Practise Docs and Sheets", body: "In Docs, practise headings, paragraphs, bullets, links, and page layout. In Sheets, practise entering data, resizing columns, sorting, filtering, and checking for blank cells or duplicates. Never change a live client record until you understand the rules and have permission." }
    ],
    exercise: "Create a dummy contact sheet with five fictional businesses. Add columns for Business, Website, Contact Role, Status, and Next Action. Sort it by Status and check that no row is missing a business name.",
    quiz: { question: "What should you do before editing a client's original file?", options: ["Overwrite it immediately.", "Check the client's instructions, make a working copy if appropriate, and preserve the original.", "Rename it after a random word."], answer: 1, explanation: "Preserving source files and following the client's version rules prevents accidental data loss." },
    tools: ["Google Drive", "Google Docs", "Google Sheets", "A sample PDF or image"],
    setupSteps: ["Practise downloading and uploading a dummy file.", "Rename the file using a clear name and date.", "Create a folder and move the file into it.", "Open a Sheet and enter five fictional rows.", "Sort and filter the data, then check for mistakes."],
    deliverable: "A sample folder and a clean spreadsheet with five fictional records.",
    qualityChecks: ["No real personal information is included.", "The file names are clear.", "The spreadsheet has headings and no accidental blank rows."]
  }),
  lesson({
    id: "zero-communication", title: "Write clear and polite client messages", minutes: 10,
    goal: "Send updates that explain what happened, what you need, and what happens next.",
    sections: [
      { heading: "Use a simple message pattern", body: "A professional message does not need difficult English. It needs a clear point. Use this order: greeting, reason for writing, useful detail, action or question, and next update. Keep sentences short. If you are unsure, ask a focused question instead of guessing.", bullets: ["Greeting: Hi [Name].", "Purpose: I'm preparing the weekly report.", "Status: The verified sections are complete.", "Question: Could you confirm the missing sales figure?", "Next step: I'll finish the report after confirmation."] },
      { heading: "Be careful with promises", body: "Do not promise refunds, delivery dates, discounts, publication, or account changes unless the client has given you authority and the facts are confirmed. If a task is delayed, tell the client early, explain the blocker, and offer a realistic next update." }
    ],
    exercise: "Write a short update to a fictional client. Tell them that two tasks are complete, one task is waiting for a missing file, and you need confirmation before continuing.",
    quiz: { question: "You are missing information needed to finish a task. What is best?", options: ["Guess so the task looks finished.", "Ask one clear question, explain why it is needed, and state the next step.", "Stay silent until the client notices."], answer: 1, explanation: "Clear questions prevent mistakes and help the client remove blockers." },
    tools: ["Gmail", "Google Docs", "A client-approved chat tool"],
    setupSteps: ["Open a blank document.", "Write one status update using the five-part pattern.", "Read it aloud to check that it sounds natural.", "Remove unnecessary details and unclear promises.", "Save it as a practice message, not as a real client email."],
    deliverable: "A reusable client progress update in your own words.",
    qualityChecks: ["The message says what is complete.", "It names the blocker clearly.", "It asks for one specific action.", "It does not promise an unconfirmed result."],
    template: { title: "Beginner client update", content: "Hi [Client name],\n\nCompleted: [Task 1] and [Task 2].\n\nWaiting on: [Specific file or decision]. I need this so I can [reason].\n\nCould you please [one clear action]? Once I receive it, I will [next step].\n\nThank you,\n[Your name]" }
  }),
  lesson({
    id: "zero-task-management", title: "Organise tasks and deadlines", minutes: 10,
    goal: "Use a simple task board so you know what to do, what is waiting, and what is finished.",
    sections: [
      { heading: "Every task needs five details", body: "A useful task record includes a clear task name, owner, due date, status, and next action. Add priority when several tasks compete. Avoid vague task names such as 'work on project'. Write an action that can be completed and checked.", bullets: ["To do: not started.", "In progress: currently being worked on.", "Waiting: blocked by another person or missing information.", "Review: ready for checking or approval.", "Done: completed and saved in the agreed location."] },
      { heading: "Plan your day realistically", body: "Check deadlines and dependencies before starting. Break large tasks into smaller actions. Leave time for review and unexpected requests. If two urgent tasks conflict, ask the client which one takes priority instead of silently choosing." }
    ],
    exercise: "Create a five-card task board for a fictional online shop. Include one urgent customer issue, one product update, one weekly report, one task waiting for approval, and one completed task.",
    quiz: { question: "A task is blocked because the client has not sent a file. What status should you use?", options: ["Done", "Waiting", "Delete"], answer: 1, explanation: "Waiting makes the blocker visible and prevents the task from being mistaken for completed work." },
    tools: ["Trello or Notion free option", "Google Sheets if you prefer a spreadsheet", "Google Calendar for time-specific deadlines"],
    setupSteps: ["Create lists named To do, In progress, Waiting, Review, and Done.", "Create one card for each practice task.", "Add a due date and next action.", "Move cards only when their status really changes.", "Write a short daily update from the board."],
    deliverable: "A five-task practice board with clear statuses and due dates.",
    qualityChecks: ["Every task has a clear action.", "Waiting tasks show what is missing.", "Due dates are realistic and use the correct time zone."]
  }),
  lesson({
    id: "zero-timezones", title: "Work with schedules and time zones", minutes: 8,
    goal: "Avoid missed meetings by confirming dates, times, and time zones before scheduling.",
    sections: [
      { heading: "Never guess the time zone", body: "A client may be in another country. When they say '10 AM', ask which time zone if it is not stated. Confirm the date as well as the time. Some countries change clocks during the year, so use the calendar's time-zone setting rather than calculating from memory.", bullets: ["Write dates clearly, for example 9 December 2026.", "Include the time zone, such as Manila time or the client's stated zone.", "Check the calendar event after saving it.", "Add the meeting link, attendees, and purpose."] },
      { heading: "Protect meeting time", body: "A calendar is not just a list of calls. Include preparation time and a buffer between meetings. Do not move a client's meeting without permission. If a conflict appears, explain it and ask which commitment should take priority." }
    ],
    exercise: "Create a fictional calendar entry for a client meeting. Include the date, time zone, attendees, meeting link placeholder, purpose, and a 15-minute preparation block.",
    quiz: { question: "A client says 'Let's meet at 9 AM' but does not state the time zone. What should you do?", options: ["Assume it means your local time.", "Ask the client to confirm the time zone before sending the invitation.", "Choose any time that looks free."], answer: 1, explanation: "Confirming the time zone prevents missed meetings and confusion." },
    tools: ["Google Calendar", "Google Meet or the client's meeting platform"],
    setupSteps: ["Open Calendar and confirm your own time zone.", "Create a practice event.", "Add the client's stated time zone if known.", "Add a purpose and meeting-link placeholder.", "Check the event display before saving."],
    deliverable: "A complete sample calendar event and preparation block.",
    qualityChecks: ["The date and time zone are explicit.", "The purpose is clear.", "A preparation buffer is included."]
  }),
  lesson({
    id: "zero-practise-niche", title: "Complete your first niche practice task", minutes: 12,
    goal: "Move from watching lessons to doing one small task with dummy information.",
    sections: [
      { heading: "Choose a task small enough to finish", body: "Do not try to build a whole business website on your first day. Choose one clear output from your niche: five organised records, one customer reply, three social graphics, one short edited clip, or one appointment tracker. A small finished sample is more useful than a large unfinished project.", bullets: ["Read the task brief twice.", "List the information you need.", "Use fictional data or assets you are allowed to use.", "Follow the steps in your chosen learning path.", "Check the result before calling it finished."] },
      { heading: "Practise the client workflow", body: "Work as if a client will review the output. Keep a copy of the brief, record your steps, and note any question you would ask before proceeding. If the task requires a paid tool or private client access, use a safe dummy alternative instead." }
    ],
    exercise: "Open your chosen niche path and complete its first practice exercise. Write what you created, which tools you used, what you checked, and what you still need to learn.",
    quiz: { question: "What makes a good first practice project?", options: ["A large project copied from a real client's private files.", "A small, finished, clearly labelled sample using dummy or permitted materials.", "A screenshot of an app you have never used."], answer: 1, explanation: "A small finished sample lets a client review your process without exposing private data or pretending you have client experience." },
    tools: ["The tools listed in your chosen niche starter kit", "Google Drive for your sample output"],
    setupSteps: ["Choose one niche path.", "Read the starter-tool list and first lesson.", "Prepare dummy data or permitted practice assets.", "Complete the task without skipping the quality checks.", "Save the output in your 03-Portfolio folder."],
    deliverable: "One finished, labelled practice sample from your chosen niche.",
    qualityChecks: ["The sample uses dummy or permitted materials.", "The file is complete and readable.", "The work is labelled as a practice sample.", "I can explain how I made it."]
  }),
  lesson({
    id: "zero-portfolio", title: "Build an honest beginner portfolio", minutes: 12,
    goal: "Show what you can do through practice samples, even if you have never had a paid client.",
    sections: [
      { heading: "A portfolio is proof, not decoration", body: "A beginner portfolio can contain self-initiated practice projects. Label them clearly. Do not invent a client, testimonial, revenue result, or number of customers. A client wants to see the task, your process, and the quality of the output.", bullets: ["Sample 1: a basic task in your chosen niche.", "Sample 2: a second task showing a different skill.", "Sample 3: a short case study explaining your workflow and quality checks."] },
      { heading: "Write a simple case study", body: "Use five headings: Brief, Goal, My Process, Final Output, and What I Checked. Include screenshots or view-only links. Remove personal details and make sure you own or have permission to show every asset. If the work is fictional, say so." }
    ],
    exercise: "Create a one-page case study for your first practice project. Include the fictional or practice label, task brief, tools used, steps, final output link, and three quality checks.",
    quiz: { question: "You created a sample project for a fictional shop. How should you describe it?", options: ["A paid project for a real client.", "A self-initiated concept or practice project for a fictional shop.", "A client testimonial."], answer: 1, explanation: "Honest labels build trust and still allow clients to assess your skill." },
    tools: ["Canva Free or Google Docs for a portfolio page", "Google Drive for view-only sample links"],
    setupSteps: ["Choose your strongest finished practice sample.", "Write the brief and goal in plain language.", "Show the process and tools you genuinely used.", "Add the final output or screenshots.", "Label the project honestly and remove private information."],
    deliverable: "One portfolio case study and a view-only link to the sample.",
    qualityChecks: ["The sample is clearly labelled as practice.", "No invented client results or testimonials appear.", "The link opens and the text is readable."]
  }),
  lesson({
    id: "zero-resume-profile", title: "Prepare a beginner resume and profile", minutes: 10,
    goal: "Present transferable skills, training, and practice work without pretending to have experience you do not have.",
    sections: [
      { heading: "Lead with the service you want to provide", body: "A beginner resume should make your direction clear. Use a simple headline such as 'Entry-Level Customer Support VA | Email and Ticket Practice' only if it accurately describes your current skills. Include education, transferable experience, tools you have actually used, and labelled portfolio samples.", bullets: ["Use clear contact information and a professional email.", "Describe real responsibilities from previous work, school, volunteering, or projects.", "List tools only if you can explain what you used them for.", "Link to practice samples and label them as practice."] },
      { heading: "Do not copy a fake resume", body: "Never copy another person's work history, certifications, or client results. If you are new, say that you are entry-level and show how you have prepared. A clear beginner profile is better than a false senior profile that you cannot defend in an interview." }
    ],
    exercise: "Draft a beginner headline, a three-sentence summary, five genuine skills, and one portfolio project entry. Ask someone you trust to check spelling and clarity.",
    quiz: { question: "You have no paid VA experience yet. What should you put in your profile?", options: ["Invent a client and a job title.", "Show transferable experience, skills you can demonstrate, and labelled practice projects.", "Claim every tool as advanced."], answer: 1, explanation: "Clients can assess honest evidence. Do not claim paid experience or expertise you do not have." },
    tools: ["Google Docs", "Your portfolio folder", "A simple resume template"],
    setupSteps: ["Write the service you are learning at the top.", "List real work, school, volunteer, or personal project examples.", "Add tools only when you have practised them.", "Link one portfolio sample.", "Proofread names, dates, links, and contact details."],
    deliverable: "A one-page beginner resume draft and a short profile summary.",
    qualityChecks: ["Every claim is true.", "Practice work is labelled.", "The profile says what service I want to offer."]
  }),
  lesson({
    id: "zero-find-clients", title: "Find legitimate beginner opportunities", minutes: 12,
    goal: "Search for suitable opportunities, verify the employer, and avoid common job scams.",
    sections: [
      { heading: "Look for a real task match", body: "Read the full job post. Identify the business outcome, recurring tasks, tools, schedule, and must-have skills. Apply when you can show relevant evidence or a realistic learning plan. Do not send the same generic message to every listing.", bullets: ["Check the company name and official website.", "Compare the job post with the company's public information.", "Look for a clear role, task list, contact method, and reasonable hiring process.", "Track where you applied and when you should follow up."] },
      { heading: "Recognise red flags", body: "Stop and verify if someone asks you to pay an upfront fee to get hired, buy gift cards, receive or transfer money through your personal account, share a one-time passcode, or install unknown remote-access software. Be careful with unusually high pay for almost no work. Do not send sensitive identity documents until the employer and secure process are verified." }
    ],
    exercise: "Find one public job post that matches your chosen niche. Do not contact the employer yet. Write the top three requirements, the evidence you can show, and any questions or red flags.",
    quiz: { question: "A recruiter says you must pay a registration fee before they schedule an interview. What should you do?", options: ["Pay immediately.", "Pause, independently verify the employer, and do not pay to obtain a job.", "Send your OTP instead."], answer: 1, explanation: "Upfront payment requests are a serious warning sign. Verify the employer independently and protect your accounts." },
    tools: ["A job application tracker in Google Sheets", "Official company websites", "A professional email address"],
    setupSteps: ["Choose a job board or professional network relevant to your location and niche.", "Search using your service title and 'entry level' or 'junior'.", "Open the full listing and note its requirements.", "Check the employer independently.", "Record the link, date, evidence match, and next action in your tracker."],
    deliverable: "One verified opportunity analysis and one tracker entry.",
    qualityChecks: ["I read the full listing.", "I checked the employer independently.", "I did not pay or share security codes.", "I identified honest evidence for the role."]
  }),
  lesson({
    id: "zero-application", title: "Write a tailored application message", minutes: 10,
    goal: "Explain why you match one role and show relevant proof in a short, respectful message.",
    sections: [
      { heading: "Use the client's words", body: "Start by naming the task the client needs help with. Then connect it to one real example from your background or one labelled practice sample. Keep it short and specific. Avoid saying 'I can do everything' or listing every app you have heard of.", bullets: ["Mention the role or task accurately.", "Show one relevant piece of evidence.", "Explain one practical step you would take.", "Ask a clear next-step question."] },
      { heading: "Follow up respectfully", body: "If the job post allows follow-ups, send one polite message after a reasonable interval. Add useful context rather than repeating 'Any update?'. Respect a rejection, a closed listing, or a request not to contact." }
    ],
    exercise: "Write a 100- to 140-word application for a fictional entry-level VA role. Include the client's task, one honest proof point, your availability, and a polite next step.",
    quiz: { question: "What makes an application stronger?", options: ["A long generic biography.", "A clear match between the client's task and honest evidence you can show.", "A claim that you have used every tool."], answer: 1, explanation: "A tailored message makes it easy for the client to see how your skills relate to their task." },
    tools: ["Google Docs", "Your resume and portfolio link", "Your application tracker"],
    setupSteps: ["Copy the role title and the main task from the listing.", "Choose one relevant example from your resume or practice portfolio.", "Write a short message connecting the task to your evidence.", "Check the recipient name and links.", "Save the date and message in your tracker."],
    deliverable: "One tailored application message for a real or fictional job post.",
    qualityChecks: ["The message is specific to the role.", "Every claim is true.", "The portfolio link works.", "The message has a polite next step."],
    template: { title: "Beginner VA application", content: "Hi [Name],\n\nI saw that you need help with [specific task]. I am building my skills in [niche/service] and have practised [relevant task] in a clearly labelled sample: [link].\n\nFor your workflow, I would start by [one practical step], then check [quality point] before handing it over.\n\nI am available [accurate schedule and time zone]. Would you be open to a short conversation about your priorities?\n\nThank you,\n[Your name]" }
  }),
  lesson({
    id: "zero-first-interview", title: "Prepare for your first client interview", minutes: 12,
    goal: "Know what to prepare, what to say, and what to ask during a first client conversation.",
    sections: [
      { heading: "Prepare before the call", body: "Read the job post and the company's public information. Open your resume and portfolio. Test your microphone, camera if needed, internet, and meeting link. Join a few minutes early. Keep notes nearby, but do not read a long script word for word.", bullets: ["Prepare a 30- to 45-second introduction.", "Choose two real examples: one skill and one problem you solved or practised.", "Prepare a question about the client's priorities.", "Know your availability and time zone."] },
      { heading: "Use a simple answer structure", body: "For experience questions, use Situation, Task, Action, Result (STAR). If you have no paid client experience, use a practice project and say it is a practice project. Explain what you did, what you checked, and what you learned. Never invent a client or a result.", bullets: ["Situation: what was the task or scenario?", "Task: what needed to be done?", "Action: what steps did you take?", "Result: what was completed or learned?"] },
      { heading: "Ask the client questions too", body: "An interview is also your chance to understand the work. Ask about the first priority, expected output, tools, approval rules, communication, working hours, and how success will be measured. Do not accept unclear work or share sensitive information before verifying the process." }
    ],
    exercise: "Write your 45-second introduction and prepare answers to: 'Tell me about yourself', 'How would you handle a task you have never done?', and 'Why should I choose you as a beginner?' Use only real examples.",
    quiz: { question: "You are asked about experience you do not have. What should you do?", options: ["Invent a client story.", "Be honest, show a relevant practice sample or transferable skill, and explain how you would learn the client's process.", "Say you can do anything without proof."], answer: 1, explanation: "Honesty plus relevant evidence is stronger and safer than an invented work history." },
    tools: ["InterviewMate AI practice mode", "Your resume", "Your portfolio samples", "A headset and stable connection"],
    setupSteps: ["Open the Interview Gym and choose beginner questions.", "Write your introduction in your own words.", "Practise two STAR examples out loud.", "Test your microphone and meeting link.", "Prepare three questions for the client."],
    deliverable: "A first-interview preparation sheet with an introduction, two examples, and three client questions.",
    qualityChecks: ["My examples are true.", "I can explain my practice project.", "I know what to ask the client.", "My microphone and meeting link are tested."]
  }),
  lesson({
    id: "zero-discovery-scope", title: "Understand the task before you agree", minutes: 10,
    goal: "Turn a client conversation into a clear scope, deliverables, schedule, and approval process.",
    sections: [
      { heading: "Ask what success looks like", body: "Before accepting work, understand the problem and expected output. Ask how often the task happens, what tools are used, who approves it, and what to do when information is missing. A task like 'manage my social media' is too broad until the client explains the platforms, content volume, approvals, and boundaries.", bullets: ["What exactly should I deliver?", "How often and by what deadline?", "What tools and access will I use?", "What must be approved before publishing or sending?", "What is outside the agreed scope?"] },
      { heading: "Record the agreement", body: "Write down the deliverables, schedule, communication channel, fee, billing dates, review process, and how additional work will be approved. Use a written agreement suitable for the work and ask a qualified professional if you need legal advice. Never make a payment, purchase, refund, or account change without authorisation." }
    ],
    exercise: "Create a one-page scope for a fictional client who needs five customer-support draft replies each weekday. Include what is included, what is excluded, client approvals, schedule, and fee placeholders.",
    quiz: { question: "A client asks you to 'handle everything'. What should you do first?", options: ["Agree immediately and decide the tasks later.", "Clarify specific deliverables, limits, approvals, schedule, and commercial terms.", "Ask for every password before discussing the work."], answer: 1, explanation: "A clear scope protects both sides and prevents accidental work outside your authority." },
    tools: ["Google Docs for a written scope", "Google Calendar for agreed work hours", "Google Sheets for deliverable tracking"],
    setupSteps: ["List the tasks discussed with the client.", "Turn each task into a specific deliverable.", "Write the schedule and review points.", "List tasks that are excluded or require approval.", "Record the agreed fee and billing terms in the appropriate written agreement."],
    deliverable: "A one-page scope-of-work draft with placeholders for agreed terms.",
    qualityChecks: ["Deliverables are measurable.", "Approval boundaries are clear.", "The schedule and time zone are stated.", "No legal or financial terms were invented."],
    template: { title: "First client scope checklist", content: "CLIENT: [Name]\nSERVICE: [Specific service]\nDELIVERABLES: [Outputs and frequency]\nSCHEDULE: [Days, hours, time zone]\nTOOLS: [Client-approved tools]\nAPPROVALS: [What needs client approval]\nEXCLUSIONS: [What is not included]\nCOMMUNICATION: [Channel and update frequency]\nFEE / BILLING: [Agreed terms]\nCHANGE PROCESS: [How extra work is approved]\nSTART DATE: [Date]" }
  }),
  lesson({
    id: "zero-onboarding-deliver", title: "Start the work, deliver, and build trust", minutes: 11,
    goal: "Follow a safe client onboarding routine, deliver the first task, and close the loop professionally.",
    sections: [
      { heading: "Before starting", body: "Confirm the written scope, deadline, tools, access, communication rules, and first priority. Request only the access you need. Use the client's approved password manager or individual account permissions. Do not store passwords in a spreadsheet or ordinary chat.", bullets: ["Confirm the first task and definition of done.", "Confirm where files should be saved.", "Confirm what must be reviewed before sending or publishing.", "Confirm how to report blockers and urgent issues."] },
      { heading: "Deliver and report", body: "Check your work before handover. Save the final file in the agreed location, use a clear name, and tell the client what is complete. Include any open question or item waiting for approval. Do not claim a task is finished if it still needs review.", bullets: ["Check accuracy and formatting.", "Check links and permissions.", "Record what changed.", "Send a short handoff with the next action."] },
      { heading: "Grow the relationship", body: "Ask for feedback and use it to improve your process. Keep a record of approved work samples, but ask permission before sharing client work publicly. When an engagement ends, follow the client's instructions for returning files and removing access. Do not use private client information in your portfolio." }
    ],
    exercise: "Write an end-of-task handoff for a fictional client. Include the completed deliverable, quality checks, one item awaiting approval, and the next action.",
    quiz: { question: "You finished a task but one part still needs client approval. What should your update say?", options: ["Everything is fully finished.", "The completed part, the item awaiting approval, and the exact decision needed.", "Nothing until the client asks."], answer: 1, explanation: "A clear handoff shows progress without hiding unfinished or unapproved work." },
    tools: ["Google Drive", "Google Docs or Sheets", "Client-approved communication channel", "Task board"],
    setupSteps: ["Review the scope and first task.", "Confirm access and approval rules.", "Complete the task using the documented workflow.", "Run the quality checklist.", "Send a handoff with the file link and next action."],
    deliverable: "A sample handoff note and a completed quality checklist.",
    qualityChecks: ["The final file is saved in the right place.", "The client can open the link.", "Open questions are visible.", "No private client information is included in public samples."]
  }),
  lesson({
    id: "zero-30-day-plan", title: "Follow your first 30-day learning plan", minutes: 8,
    goal: "Turn the Academy into a practical month-long plan with clear outputs and realistic expectations.",
    sections: [
      { heading: "A steady plan beats random tutorials", body: "You do not need to master every VA niche in one month. Choose one service, practise a little every day, and finish evidence you can show. Your goal is to become more prepared and more credible—not to guarantee a client by a certain date.", bullets: ["Week 1: learn the basics, set up tools, and practise simple digital tasks.", "Week 2: complete two niche-specific practice tasks.", "Week 3: create two or three portfolio samples and prepare your resume.", "Week 4: research suitable roles, send tailored applications, and practise interviews."] },
      { heading: "Measure what you can control", body: "Track lessons completed, practice outputs, applications sent, follow-ups, and interview practice. A client decision is outside your control. Focus on improving the quality and relevance of your work, learning from feedback, and applying safely." }
    ],
    exercise: "Write your own 30-day plan with at least three learning sessions per week, two practice outputs, one portfolio case study, and a weekly application goal that fits your schedule.",
    quiz: { question: "What is a realistic outcome of completing the 30-day plan?", options: ["A guaranteed paying client.", "A stronger foundation, practice evidence, a portfolio draft, and a safer application process.", "Expertise in every VA niche."], answer: 1, explanation: "The plan builds readiness and evidence. Hiring decisions depend on the market, fit, and client needs." },
    tools: ["Google Calendar", "Google Sheets progress tracker", "VA Academy"],
    setupSteps: ["Choose your weekly study times.", "Schedule niche practice sessions.", "Set a date to finish your first portfolio sample.", "Set a realistic application and interview-practice target.", "Review your progress every Sunday and adjust."],
    deliverable: "A personal 30-day VA learning and client-readiness plan.",
    qualityChecks: ["The plan fits my available time.", "It includes practice outputs, not just watching lessons.", "It does not promise a guaranteed client or income."]
  })
];

export const START_HERE_TRACK: AcademyTrack = {
  id: "start-here-zero-to-va",
  title: "Start Here: Zero to Your First VA Client",
  category: "Beginner roadmap",
  level: "Beginner",
  minutes: lessons.reduce((sum, item) => sum + item.minutes, 0),
  summary: "A complete beginner roadmap. Learn what a VA does, prepare your device, set up free tools, practise one service, build proof, apply safely, and prepare for your first client conversation.",
  outcome: "A chosen niche, secure starter workspace, practice portfolio, beginner resume, tailored application, interview plan, and client-ready scope checklist.",
  skills: ["No-experience orientation", "Free tool setup", "Digital basics", "Portfolio building", "Client applications", "First interview"],
  lessons,
  starterKit: {
    tools: [
      { name: "Gmail", purpose: "Professional email and client communication", access: "Free personal account option; check current limits." },
      { name: "Google Drive, Docs and Sheets", purpose: "Store files, write documents, and organise information", access: "Free personal account option; use dummy data for practice." },
      { name: "Google Calendar and Meet", purpose: "Manage schedules and practise video calls", access: "Free personal account option; check current feature limits." },
      { name: "Canva Free", purpose: "Create simple visual portfolio samples", access: "Free plan with feature limits; paid assets are optional." },
      { name: "Trello or Notion", purpose: "Practise task boards and notes", access: "Free plan options; check current limits." }
    ],
    firstProject: "Create a VA Practice folder, a five-row sample task tracker, and one niche-specific practice output using fictional data.",
    portfolioProof: "A one-page case study showing the brief, process, final sample, and quality checks. Label it as a self-initiated practice project.",
    clientReadyChecklist: ["I can explain my chosen service.", "I can use the tools I list on my profile.", "I have at least one honest practice sample.", "I can explain my work process and quality checks.", "I can answer beginner interview questions honestly."]
  }
};
