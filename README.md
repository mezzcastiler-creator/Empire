# InterviewMate AI v3.15 — Your Complete VA Career Journey

**Learn. Build. Practise. Apply.** From zero VA experience to client-ready.

InterviewMate AI is an original VA training and interview-preparation platform. It is designed for people starting with no VA knowledge and guides them from understanding the role, choosing a niche, setting up tools, practising real workflows, building an honest portfolio, applying for work, and preparing for client interviews.

## What's new in v3.15.0 (your complete VA career journey)

- **Home page:** "From zero VA experience to client-ready." and a 7-step "How it works" sample (interviewer on the left, your private workspace on the right) with captions and play/pause.
- **Job goals (`/goals`):** one workspace per job with its own job post, optional masked resume, skills, questions, practice, reports, documents and readiness. Goals never share data.
- **Interview coach:** 12 VA roles, 9 interview formats (recruiter call, client discovery call, rate and salary talk…), follow-up questions, a level that adjusts as you answer, Tagalog explanations, and an interview report after each session.
- **18 career tools:** adds the **VA Work Simulator** (9 fictional client tasks with a rubric and sample answer) and **VA Task Help** (paste or upload a client task: plain steps in English and Tagalog, safety warnings, a draft check).
- **My journey (`/journey`):** a preparation estimate, a plan for this week, "continue where you left off" and one history with delete per item.
- Everything new runs in the browser, works without AI and is free. No database or payment changes.

Report: `docs/REPORT-v3.15.md`. Change log: `docs/CHANGELOG-v3.15.0.md`.

## What's new in v3.14.0 (GCash-only payments and launch readiness)

- **GCash is the only way to pay.** PayMongo (checkout, webhook, card, Maya and bank options) was removed from the code and the database functions. Old `PAYMONGO_*` settings do nothing; `/setup-check` asks you to delete them. Earlier PayMongo payments stay in members' history.
- **Payments open only when someone can handle them:** the GCash QR, at least one admin, and a support email (`VITE_SUPPORT_EMAIL`) must all be set.
- **Clear GCash steps for beginners:** save or scan the QR, check the name GCash shows (`ER**D F.`), pay the exact amount, send the 13-digit Ref. No. No phone number is shown and no screenshot is needed.
- **/admin:** search by Ref. No. or email, a two-item check before approving, no approving your own payment, and refunds you can record.
- **Membership ledger:** each payment gives its own days, so refunding one payment never takes away days from another (20 days left + 30 bought = 50; refund the 30 and the 20 stay).
- **One price everywhere:** landing page, plans, terms, FAQ and the account window show the server's price. No "Most chosen" label, and the plans page no longer suggests every niche has a full 15-part guide.
- **No false "Free":** if membership can't be checked, the account window says so, and it notices an approval by itself.
- **A seven-step beginner path** on the home page, from "what is a VA?" to a practice client interview.

Owner steps: `docs/QR-PAYMENTS.md` and `docs/AUDIT-v3.14.md` (audit, fixes, launch checklist). Change log: `docs/CHANGELOG-v3.14.0.md`.

> The sections below describe earlier versions. Their payment details (PayMongo, Maya, QR Ph, webhooks) no longer apply since v3.14.

## What's new in v3.11.0 (production repair)

- **Interview coach** (Practice · Learn · Progress): questions for 8 VA roles, 5 question types and 3 levels; answer by typing or speaking.
- **Feedback grounded in your answer.** AI feedback (Gemini) must quote your own words for what you did well and what to improve, explains why and how, and gives a stronger example. If it can't quote you, the reply is rejected. Without AI, a labelled quick check (simple rules, not AI) runs in your browser.
- **12 interview lessons**, each with examples, an exercise and "Practise this now".
- **Progress**: scores per skill, strongest and weakest areas, next steps; saved on the device, and in your account when signed in (scores only).
- **Accounts**: clear error messages, password strength meter, duplicate-email detection, names saved from sign-up.
- **One database file**: `supabase/schema.sql` (run once; safe to run again).
- **Fully bright home page**: hero, live-call showcase and footer in pearl and lavender.

Owner steps: `docs/OWNER-SETUP-GUIDE.md`. Results: `docs/PRODUCTION-QA-REPORT.md`.

## What's new in v3.10.1 (repair round)

- Live listening no longer doubles up after Stop/Start, reconnects by itself after a network drop, and stops silently when you leave the screen.
- Question detection: a 39-case regression set, including "Why should we hire you", indirect prompts and follow-ups ("Tell me more" waits for a tap).
- AI answers are 20–40 seconds spoken, with rules for salary (never an invented figure), weakness and "any questions for us". A timeout shows a local draft at once, with no second AI charge.
- You stay signed in through a dropped connection; double taps can't send two sign-ins or checkouts.
- During a session the answer sits right under the status bar on phones.

Full report with statuses: `docs/MISSION-REPORT-v3.10.1.md`.

## What's new in v3.10

Full list with the reason for each change: `docs/WHAT-CHANGED-AND-WHY-v3.10.md`.

- **English first.** Tagalog help is off by default. One "Tagalog help" switch at the top turns it on everywhere.
- **Natural interviewer voice.** Pre-made clips from an open-source voice model (Kokoro, Apache-2.0) for the fixed practice questions and coach lines. Choose Maya (woman) or Jordan (man). Questions built from your own job post use the best voice in your browser.
- **Record your own voice.** Every suggested answer line has Record, Play, Redo and Delete. The recording stays on your device and is never uploaded. It is not voice cloning.
- **Start here.** Five first steps for total beginners on the home page, each opening the right tool, with a small word list (VA, client, niche, portfolio).
- **Easier lessons.** Finish a lesson with the quick quiz. The writing task is now optional.
- **Security check** of payments, Pro access and premium content: `docs/SECURITY-CHECK-v3.10.md`.

## What's new in v3.9

Full list with the reason for each change: `docs/WHAT-CHANGED-AND-WHY-v3.9.md`.

- **Interview simulator:** the interviewer asks each question out loud, captions appear word by word, and every answer gets a plain review (speed, filler words, what to improve).
- **Tagalog help for live interviews:** what the question really means in Tagalog, plus three short lines in simple English built from your own profile, a teleprompter, and rescue phrases. Works offline.
- **Who is speaking?** Share the Zoom, Meet or Teams tab on a laptop and the coach tells the interviewer's voice from yours by audio channel (not voice recognition; nothing is recorded).
- **First Client Roadmap:** tool #16, ten plain steps with scripts from zero to your first client talk.
- **Readable everywhere:** no more tiny spaced-out capital labels, higher contrast, larger small text, a "what is a VA?" section for complete beginners, and a side scroll indicator on phones.
- **Owner setup check:** open `/?setup-check` on your Netlify site to confirm Supabase sign-up and the PayMongo webhook are wired correctly. It never shows a key. Taglish steps: `docs/NETLIFY-TEST-GUIDE.md`.

## What's new in v3.8

- **Brighter design.** Pearl and lavender for learning, tools, plans and account screens; midnight indigo only for the home hero, Pro showcases, the Live Interview Studio console and the footer. The 3D pearl, glass, scroll reveals, tilt and magnetic buttons are kept.
- **Accounts:** forgot/reset password, email-link handling, resend confirmation, profile name, payment history and account deletion. No sign-up form is shown until Supabase is connected; an owner setup panel shows instead.
- **Payments:** a payment history table, failed-payment records, refund status, a "confirming your payment" screen that waits for PayMongo's signed webhook, and a plans comparison page. Pro is prepaid and renewed manually.
- **Pro content on the server:** the full Practice Lab, Interview Gym, mock client projects and guide parts 4–15 are no longer in the public bundle. A test scans the built site for locked text.
- **16 career tools**, all working on the device: First Client Roadmap (10 plain steps with scripts), Niche Finder, Skills Assessment, Learning Planner (30-day roadmap), Free Tools Directory, VA Dictionary, Mock Client Projects, Onboarding Simulator, Client Communication Studio, Portfolio Builder, Application Tracker, Job Safety Center, First Client Sprint, Bookmarks & Notes, Progress Dashboard and Download Center.
- **Graphic Design VA guide** in the new 15-part format.

Owner setup: [docs/OWNER-SETUP-GUIDE.md](docs/OWNER-SETUP-GUIDE.md). Environment variables: [docs/ENVIRONMENT-VARIABLES.md](docs/ENVIRONMENT-VARIABLES.md). Test results (v3.11.0): [docs/PRODUCTION-QA-REPORT.md](docs/PRODUCTION-QA-REPORT.md). Known issues: [docs/KNOWN-ISSUES.md](docs/KNOWN-ISSUES.md).

## What's new in v3.7.1

- Netlify source archive is now flat-root packaged, so `package.json` and `netlify.toml` are at the deployment root.
- Production build uses `vite build`; strict TypeScript checks remain available separately with `npm run typecheck`. Use `npm run verify` for the full validation sequence in a complete Node 22 environment.

## What's new in v3.7

- **Real Free Preview / Pro separation.** Free visitors can view all niche outlines, complete the first three Start Here lessons, try one sample lesson in each niche, use three starter templates, try one Practice Lab scenario, practise three Interview Gym questions, and preview the Original Classroom. Pro unlocks all lesson bodies, the full 88-lesson classroom, all templates, the complete Practice Lab and Interview Gym, Client Launchpad, and the custom-profile live interview copilot with a local answer coach. Paid Gemini adds optional private-profile generative AI.
- **Server-side premium curriculum delivery.** The public React bundle now contains only free preview lesson content and course outlines. The full course catalogue and templates are moved into `netlify/lib/academy` and are returned by `/api/academy-content` only after server-side verification of an active Pro membership. The endpoint is private/no-store and rejects unauthenticated or inactive accounts.
- **Membership-aware Academy.** The Academy checks `/api/billing-status` after sign-in, loads the full curriculum only for active Pro users, and otherwise keeps the free preview available. Locked lesson rows, locked templates, and upgrade calls-to-action explain what Pro unlocks.
- **Paid value is explicit.** Pro includes all 34 paths and 88 lessons, full original visual classroom, all 31 templates, all practice and interview scenarios, Client Launchpad, cloud progress, the live interview copilot with automatic question detection and a local profile-based answer coach, plus optional Gemini-powered resume/job-fit analysis and generative answers.
- **No manual interviewer/candidate toggle.** The Live Copilot listens continuously and flags question-like phrases. Ordinary statement-like answers are usually ignored. The browser's standard Web Speech API does not identify speaker identity, so uncertain detections still need review.
- **Independent microphone hardware test.** The Microphone Test Center now measures actual microphone input level with `getUserMedia`/Web Audio separately from browser speech recognition. This distinguishes a hardware/permission problem from a browser transcription-service problem.
- **Speech recognition improvements.** The recognizer defaults to English (Philippines), keeps the "speech received" state across recognizer restarts, and explains when the browser returned no transcript.
- **Video/classroom navigation.** Opening a lesson or changing Academy tabs scrolls back to the top. Selecting a classroom lesson scrolls the player into view. The mobile listening status bar is more compact, and readiness rows no longer squeeze their text into a narrow column.
- **Account and checkout diagnostics.** The register/sign-in form is hidden until Supabase is configured. The plan screen reports required Supabase/PayMongo setup and separately labels paid Gemini as an optional enhancement, without exposing secrets. Checkout stays disabled only until accounts and payments are ready.
- **Payment-method wording corrected.** QR Ph can be scanned using supported apps such as GCash, Maya, GoTyme, and participating banks. Separate GCash/Maya wallet buttons require merchant eligibility and activation. QR Ph is prepaid and does not imply automatic recurring billing.

## Free Preview vs Pro

| Feature | Free Preview | Pro Career Studio |
|---|---|---|
| VA career paths | View all 34 outlines | Full 34 paths |
| Start Here course | First 3 beginner lessons | All 18 lessons |
| Other niche paths | 1 sample lesson per path | All 70 remaining lesson bodies |
| Original Classroom | Sample walkthroughs | All 88 walkthroughs |
| Template Vault | 3 starter templates | All 31 templates |
| Practice Lab | 2 sample scenarios | All 6 scenarios and feedback |
| Interview Gym | 3 sample questions | All 22 questions, including first-client call practice |
| Career tools (16) | All 16, saved on your device | All 16 |
| Mock client projects | 2 fictional briefs | All 8 fictional briefs |
| 15-part niche guide (Graphic Design VA) | Parts 1–3 and the outline | All 15 parts, with a fictional client example and an original video script |
| Client Launchpad | Preview of outputs | Editable offer, outreach, portfolio, and 30-day builders |
| Interview preparation | Fictional scripted demo + microphone test | Custom-profile live copilot with local answer coach; optional paid Gemini enhancement |
| Progress | Local on this device | Local plus account sync after Supabase setup |

Free progress is measured against the accessible preview lessons, not against the full paid course. A completed free preview is not represented as completion of the entire course.

## Owner guides

- [Owner setup guide (v3.11)](docs/OWNER-SETUP-GUIDE.md)
- [v3.8 change log](docs/CHANGELOG-v3.8.0.md)
- [v3.8 QA report](docs/QA-REPORT.md)
- [Before and after (v3.8)](docs/BEFORE-AFTER-v3.8.md)
- [Academy audit (v3.8)](docs/ACADEMY-AUDIT-v3.8.md)
- [Merge checklist (v3.8)](docs/MERGE-CHECKLIST.md)

- [Netlify build packaging fix](docs/NETLIFY-BUILD-FIX-v3.7.1.md)
- [v3.7.1 change log](docs/CHANGELOG-v3.7.1.md)
- [Change log](docs/CHANGELOG-v3.7.0.md)
- [What changed and why](docs/FEATURES-AND-WHY-v3.7.0.md)
- [Pro content access control](docs/PRO-ACCESS-CONTROL.md)
- [Gemini privacy and cost](docs/GEMINI-PRIVACY-AND-COST.md)
- [Account and payment setup](docs/SETUP-AUTH-BILLING.md)
- [Phone deployment](docs/PHONE-DEPLOYMENT.md)
- [Responsive review and remaining tests](docs/RESPONSIVE-TEST-REPORT-v3.7.0.md)

## Current integration status

The code includes:
- Supabase email/password authentication and session restore.
- Supabase-backed membership and progress lookup.
- Pay by the owner's GCash QR, with each payment approved by the owner at `/admin` (PayMongo was removed in v3.14).
- Server-side membership checks for AI endpoints and the full Academy content endpoint.
- Referral-code capture and referral links.
- Gemini API generation with a local practice fallback.

**These features do not become live just because the code is deployed.** The site owner must create/connect Supabase, run the SQL, add the environment variables, make their account an admin, set a support email, and set up paid Gemini only if they want private-profile generative AI enhancements. No API keys or passwords are included in this package.

### Required setup for registration and login
- Create a Supabase project.
- Run `supabase/schema.sql` (one file, safe to run again).
- Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in the correct Netlify contexts.
- Set the final Site URL and redirect URLs in Supabase Auth.
- Redeploy, then test sign-up, email confirmation, sign-in, session restore, and sign-out.

### Required setup for real payments (GCash QR only)
- The GCash QR is already in `public/pay/gcash.png` (recipient shown as `ER**D F.`).
- Make your own account an admin in Supabase (SQL in `docs/QR-PAYMENTS.md`, section 2). There is no admin sign-up on the website.
- Set `VITE_SUPPORT_EMAIL` to an inbox you check, then redeploy.
- Confirm the 13-digit GCash Ref. No. format with one real payment of your choosing before launch (`docs/QR-PAYMENTS.md`).
- Pro payments stay closed until accounts, the QR, an admin and the support email are all in place. The local live-interview coach works without an AI API. Paid Gemini is optional and enables generative analysis/answers for private profiles; it must be configured before advertising that enhancement.

### Gemini: why the private AI tier is paid
Gemini has an unpaid/free tier, but Google's current terms say prompts and responses from unpaid services may be used to improve Google products and may be reviewed by humans; Google says not to submit sensitive, confidential, or personal information. That is not appropriate for a learner's real resume or private interview profile. Paid Gemini API usage is not used to improve Google's products under the published terms. Therefore:
- Free tier: synthetic/demo questions only; no real resumes or private candidate profiles.
- Pro local interview coach: automatic question detection and evidence-based answer drafts for the learner's own reviewed profile work without a Gemini API. Free users can only try the fictional scripted demo and microphone test.
- Optional Pro personal-profile AI: paid Gemini API, strict usage limits, and active Pro membership.
- No API budget: the complete Pro Academy and local interview coach still work; generative AI is simply not enabled.

## Interview and microphone limits

- Automatic question detection classifies transcript wording; it does not perform speaker diarization or identify a voice as "client" or "candidate".
- The browser can listen to sound picked up by the device microphone. A normal mobile website cannot capture the internal audio of Zoom/Meet running in another app on the same phone.
- The hardware meter checks microphone input level separately from Web Speech transcription. If the meter moves but no words appear, the browser's speech service, language setting, network, or audio routing may be the problem.
- Recognition accuracy and latency depend on browser, language, room noise, network, and device. No instant-response guarantee is made.
- AI suggestions are drafts. The candidate must review accuracy and never claim experience, skills, or results they do not have.

## Deploy from a phone

A source ZIP is not a built static site. It must be built by Netlify or another build environment:
1. Keep the project in the GitHub repository connected to Netlify, or create/connect a private repository.
2. Upload the extracted project files to the repository from the phone (Android Files can extract the ZIP); commit the changes.
3. In Netlify, confirm `npm run build` as the build command and `dist` as the publish directory. The included `netlify.toml` configures the function directory.
4. Add the environment variables in `docs/SETUP-AUTH-BILLING.md`.
5. Wait for the cloud build to complete. Test the generated deploy preview before replacing the production site.

## Validation status

See [docs/QA-REPORT.md](docs/QA-REPORT.md) for the v3.8 results: `npm ci`, typecheck, the full test suite (including real-Postgres billing SQL tests and a built-bundle scan for locked Pro text), the production build, eight screen widths and an automated accessibility scan. It also lists everything that could **not** be tested here (live Supabase, PayMongo sandbox payments, Netlify deploy, real phones and microphones).

## Developer commands

```bash
npm ci
npm run typecheck
npm test
npm run build
npx netlify dev
```
