# InterviewMate AI v3.6.0 — Beginner-first Academy and interview fixes

## Academy and original learning content
- Added **Start Here: Zero to Your First VA Client**, an 18-lesson ordered course for learners with no VA experience.
- Added beginner lessons for equipment and internet readiness, professional email and account security, free starter tools, computer/file skills, communication, task tracking, time zones, niche practice, portfolio proof, resumes, job search safety, applications, client interviews, scope, onboarding, and a 30-day plan.
- Added a niche starter kit to every learning path: tools, access notes, first practice project, portfolio proof, and a client-readiness checklist.
- Added three specialist paths: Event & Webinar Operations VA, Customer Success & Client Onboarding VA, and Accessible Documents & Formatting VA.
- Expanded Customer Support Specialist with a ticket tracker, approved reply workflow, and ticket closeout/reporting lessons.
- Expanded Template Vault with a beginner dictionary, first-week setup checklist, and first-client interview cheat sheet.
- New catalogue totals: **34 learning paths, 88 lessons, 31 templates**.

## Practice and learning completion
- Added a per-lesson practice workspace. Drafts save on the current device and are not sent to Gemini.
- A learner must save a practice response (at least 60 characters) and pass the knowledge check before the lesson can be marked complete.
- Editing a saved response resets that lesson's completion state so progress reflects the latest work.
- Reset Progress also clears locally saved practice drafts.

## Original Classroom
- The classroom now lets learners choose every lesson in every path, rather than showing only the first lesson in each path.
- Each walkthrough includes the lesson's tool list, ordered steps, practice task, and expected output when those fields are provided.
- Optional browser text-to-speech narration remains available. These are original visual walkthroughs, not third-party YouTube embeds or prerecorded human videos.

## Interview and microphone workflow
- Added a browser-local answer coach for custom questions when paid generative AI is not configured. It uses the reviewed profile to select relevant details and returns a clearly labelled practice draft, not an AI-generated or verified answer.
- Added local profile organisation and local interview-preparation question packs for free mode. The local profile organiser does not invent work history; unclear resume sections must be reviewed and completed by the learner.
- Free mode no longer sends personal resume text or custom questions to Gemini.
- Paid Gemini generation remains optional and requires owner configuration plus active Pro entitlement.
- Improved speech question scoring so cut-off fragments wait for confirmation.
- Brought the auto-generate setting near the top of the Live Copilot. Auto mode answers only high-confidence detections; uncertain fragments still wait for confirmation.
- Added a visible setup note explaining that a normal mobile website cannot capture Zoom/Meet's internal audio from another Android app on the same phone.

## Mobile and responsive UI
- Added a mobile navigation menu for Academy, Interview Setup, My Interview, Membership, Microphone Test, and Account.
- Added a visible Plans button in the mobile header so membership is not hidden behind desktop navigation.
- Improved Academy lesson, exercise, practice, quiz, and membership text sizes and touch layouts.
- Kept Academy tabs horizontally scrollable on narrow screens.

## Important production status
- Supabase registration, login, account progress sync, referrals, and PayMongo checkout still require owner credentials and SQL setup.
- GCash, Maya, GoTyme, and bank-app payments depend on the merchant's approved PayMongo methods; QR Ph is the relevant shared route when enabled.
- Referral links and sign-up attribution are included; no cash/credit reward programme is active.
- Full `npm test`, full `npm run build`, real Android microphone testing, and final live payment testing must be completed in the connected build/merchant environment before replacing production.
