# InterviewMate AI v3.6.0 — Features, reasons, and remaining work

## Product goal

InterviewMate AI is a practical VA career studio. It should take a learner from **no VA knowledge** to a clear starting niche, a working starter tool kit, practice evidence, an honest portfolio, job applications, and preparation for a first client conversation. It must not promise that a course guarantees a client or income.

## 1. Start Here: Zero to Your First VA Client

This is now the recommended first path. It contains 18 lessons in this order:

1. What a Virtual Assistant actually does.
2. Choose your first VA niche.
3. Prepare your device and workspace.
4. Create a professional email and secure accounts.
5. Set up your free beginner tool kit.
6. Learn everyday computer and file skills.
7. Write clear and polite client messages.
8. Organise tasks and deadlines.
9. Work with schedules and time zones.
10. Complete your first niche practice task.
11. Build an honest beginner portfolio.
12. Prepare a beginner resume and profile.
13. Find legitimate beginner opportunities.
14. Write a tailored application message.
15. Prepare for your first client interview.
16. Understand the task before you agree.
17. Start the work, deliver, and build trust.
18. Follow your first 30-day learning plan.

**Why:** A zero-knowledge learner needs to know what to do first, what equipment and tools are needed, how to practise, and how to show proof. A list of niche names alone is not a course.

## 2. Niche starter kits

Every learning path now has a starter kit showing:
- Which tools to practise with.
- What each tool is used for.
- Whether a free option is available or the client must provide access.
- The first practice project.
- The portfolio evidence to save.
- A short client-readiness checklist.

The kits use dummy data and warn learners not to place real customer, medical, financial, or candidate information into personal practice accounts.

**Why:** Beginners often ask, "What do I open first? What tool do I need? What do I make?" The starter kit answers those questions before the lesson list.

## 3. Course catalogue

Current totals:
- 34 learning paths.
- 88 lessons.
- 31 copyable templates.

The 34 paths are:

1. Start Here: Zero to Your First VA Client
2. Virtual Assistant Foundations
3. Executive Assistant Operations
4. Customer Support Specialist
5. Social Media Manager
6. E-commerce Operations VA
7. Real Estate Virtual Assistant
8. Lead Generation & Appointment Setting
9. Project Coordination & Operations
10. Bookkeeping Support Assistant
11. Medical Virtual Assistant — Admin Basics
12. Content & Email Marketing Assistant
13. AI & No-Code Automation VA
14. Freelance VA Business & Client Growth
15. Google Workspace & Digital Productivity
16. Remote Communication & Professional Writing
17. VA Portfolio & Proof-of-Skill Builder
18. VA Job Search & Application Strategy
19. Client Discovery Calls & Proposal Writing
20. Canva & Graphic Design VA
21. Short-Form Video Editing VA
22. Podcast & YouTube Operations VA
23. CRM & Email Marketing Operations VA
24. WordPress Website Support VA
25. Online Course & Community Operations VA
26. Data Entry & Web Research VA
27. Travel & Concierge Support VA
28. Recruitment & HR Administration VA
29. Marketplace & Amazon Operations VA
30. AI Research & Workflow Assistant
31. First Client Sprint: Offer, Portfolio & Applications
32. Event & Webinar Operations VA
33. Customer Success & Client Onboarding VA
34. Accessible Documents & Formatting VA

Three additional specialist paths cover Event & Webinar Operations, Customer Success & Client Onboarding, and Accessible Documents & Formatting. Customer Support Specialist now has more complete ticket setup, reply, escalation, and closeout guidance. All paths have a starter kit with tools, first project, portfolio proof, and readiness checks.

## 4. Practice workspace and lesson completion

Each lesson now has:
- Tools required.
- Ordered setup steps where available.
- The exercise and expected deliverable.
- A text workspace to describe or paste the learner's practice output.
- Quality checks.
- A knowledge check.

Practice drafts save locally on the current device. The learner must save a response of at least 60 characters and pass the quiz before completing the lesson. Editing the response resets completion.

**Why:** Reading a paragraph is not the same as learning a task. The learner must attempt the workflow and explain what was checked.

**Limit:** The practice text is device-local. It is not yet synced to the learner's cloud account.

## 5. Original Classroom

The Original Classroom now exposes all 88 lessons. A learner can choose a path, choose any lesson in that path, view the tools and steps, and open the full lesson to save practice. Optional narration uses the browser's built-in text-to-speech service when available.

**Why:** The classroom should not send beginners to another creator's YouTube channel as the primary teaching method.

**Limit:** These are original animated/visual walkthroughs with optional browser narration, not prerecorded human tutorial videos. A professionally recorded video library would require original recording/production work.

## 6. Free interview workflow — no Gemini required

Free mode now includes:
- Local resume text organisation into a profile draft.
- A profile review step so the learner can correct missing or misread details.
- A local role-fit checklist.
- Local behavioural and role-specific practice questions.
- A local live-question answer coach that selects relevant profile details and gives a structured answer draft.

Local answers are clearly labelled **Local practice draft · not AI**. They are not presented as verified AI answers. The learner must replace bracketed prompts and confirm every statement is true.

**Why:** The previous warning made a beginner think the interview app was broken before they had even started. Free mode should still provide a useful way to practise.

**Privacy:** Free mode does not call Gemini for personal resume analysis or custom live questions. Resume/profile text stays in the current browser session; practice drafts are stored locally on the device.

## 7. Optional paid AI

The existing Gemini integration can provide generative answers for a reviewed profile when the site owner configures a paid Gemini API tier and the learner has an active Pro entitlement.

**Why:** AI usage has a real operating cost. The platform should not pretend that an AI service is available when it is not configured or funded.

## 8. Live interview and microphone

The Live Copilot includes:
- Browser speech recognition.
- Question detection and confidence scoring.
- Confirm-before-answering mode.
- Auto-generate for high-confidence questions.
- Uncertain fragments still wait for confirmation.
- Manual question entry as a fallback.
- Earlier answer history and regenerate/shorter/simpler actions.

The Microphone Test Center checks HTTPS, browser support, microphone permission, speech capture, question detection, and answer workflow.

**Important device limit:** A normal website on an Android phone cannot directly capture Zoom/Meet's internal audio from another app on that same phone. The mic hears sound picked up by the device microphone. For a real call, use a second device on speaker, a supported desktop tab-audio capture feature in a future release, or type/paste the question. Earphones can prevent the phone microphone from hearing the interviewer.

## 9. Mobile navigation and membership

The mobile header now has visible **Plans**, **Sign in**, and menu controls. The mobile menu includes Academy, Interview Setup, My Interview, Membership, Microphone Test, and Account. Academy tabs scroll horizontally and lesson text sizes are increased.

**Why:** Mobile users should not lose access to the same product areas simply because the desktop navigation is hidden.

## 10. Login, referrals, and payment

The source includes Supabase Auth, account sessions, learner progress sync, referral link capture, PayMongo Hosted Checkout, signed webhook verification, and prepaid membership logic.

Current intended membership prices in the UI are ₱399 per 30 days and ₱3,990 per 365 days. These are configurable draft prices, not an activated merchant offer.

Philippine payment support depends on PayMongo merchant eligibility and activation. QR Ph may allow GCash, Maya, GoTyme, and participating bank apps to scan a payment QR. Direct wallet or online-banking methods depend on the merchant's approved methods. A payment screenshot must never unlock Pro; only a verified provider webhook should do that.

**Not live yet:** Supabase credentials and SQL, PayMongo merchant verification and API keys, webhook secret, live payment testing, account deletion flow, refunds/disputes, and final Terms/Privacy documents. Referral links exist, but there is no cash or credit reward programme yet.

## 11. What is still missing before launch

1. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in the connected build environment.
2. Connect Supabase and apply the documented SQL.
3. Configure PayMongo test mode, verify webhook events, then complete merchant verification before live mode.
4. Configure paid Gemini only if the business is ready to fund AI usage; set usage limits and abuse controls.
5. Test sign-up, sign-in, password reset, session expiry, sign-out, account deletion, and learner progress sync.
6. Test all membership/payment methods that the merchant account actually has enabled.
7. Test Android Chrome, iPhone Safari, tablet, and desktop in a real browser. Check 320px, 390px, 768px, 1024px, and 1440px widths.
8. Test microphone permission, language recognition, noisy rooms, and the same-phone Zoom limitation on physical devices.
9. Record original human-led video tutorials if the product needs downloadable or prerecorded videos rather than visual walkthroughs with text-to-speech.
10. Add a real referral reward programme only after rules, fraud prevention, eligibility, and terms are decided.

## 12. Validation status for this source package

- TypeScript/TSX syntax parsing: 68 files parsed, zero syntax errors.
- Standalone TypeScript check: Academy catalogue, starter kits, local profile builder, local question pack, local answer coach, and question detector passed.
- Catalogue validation: 34 paths, 88 lessons, 31 templates; no duplicate track, lesson, or template IDs; every path has a starter kit; quiz answers fall within their option lists.
- Full React/Vite build and Vitest suite: not run because package installation timed out in the current environment.
- Actual responsive browser rendering and physical-device tests: not completed. The CSS was updated for mobile and the supplied screenshots informed the fixes, but the final site still needs a browser/device test before production.
