# v3.15.0: your complete VA career journey

16 December 2026. **Deployed** on 16 December 2026 (Cloudflare worker version
`201b7263-c284-4345-9c6c-858d32848f00`), with the owner's permission.
Full report (what, why, tests, what is left): `docs/REPORT-v3.15.md`. Plan and the Final Round AI
comparison: `docs/PRODUCT-PLAN-v3.15.md`.

No database changes, no new server endpoints, no payment changes. Everything new runs in the
browser, works without AI, and is free.

## Home page
- New headline: "From zero VA experience to client-ready." Buttons: "Start learning free" and
  "Watch how it works".
- "How it works": the existing live-call sample, rebuilt as a 7-step split screen (interviewer on
  the left, the private workspace on the right): ask, detect, Tagalog, answer from the resume,
  honesty check, polish, practise. Labelled "Sample · fictional", play/pause, step tabs, captions
  (CC), no sound, no autoplay when motion is reduced or the section is off screen, no layout shift.
- "Your complete VA career journey": four tiles (Learn, Build, Practise, Apply) that open the
  Academy, the Work Simulator, the interview coach and job goals.
- Start here (7 steps): each step now has how to do it, one practical task and "done when". Step 4
  opens the new Work Simulator.
- Fixed: the headline was cut off on phones and ran under the orb on wide screens. Fixed: the brand
  name ran under the Tagalog switch at 320–359 px (also on v3.14).

## Job goals (`/goals`)
- Several goals, one per job. Each keeps its own title, company, job post link and text, status,
  notes, documents, prep checklist, practice answers and interview reports. Nothing is shared
  between goals.
- Skills the job asks for (28 known VA skills), with a lesson for each one your resume doesn't show.
- Up to 14 practice questions from that job post and that resume only.
- Readiness for that job (a coaching estimate, not a hiring prediction) and next steps.
- Optional: save your resume with a goal, only after ticking a box, and only after the name,
  emails, phone numbers, IDs, addresses and links are masked.
- Scam check of the job post, "Add to Application Tracker", "Use in interview setup", a download of
  the goal's documents, and delete (with its reports).

## Interview coach
- 12 roles (adds Graphic Design VA, Video Editing VA, Real Estate VA, Data Entry VA).
- 9 formats: mixed, tell me about yourself, HR screening, recruiter call, behavioral, situational,
  skills and tools, client discovery call, rate and salary talk, plus "This job's questions" from a
  job goal.
- Follow-up questions based on what the answer left out (one per question).
- "Adjust the level as I answer": a strong answer moves the next question up a level, a weak one
  down.
- "Ipaliwanag sa Tagalog" under each question.
- Interview report after each session: overall, communication, the five skills, strongest and
  weakest answers, missed opportunities, suggestions, lessons and questions to practise, the next
  session, and the change since your last report (same job goal only). Saved on the device.
- Delete one answer (also deletes its score in the account for signed-in members) or one report.

## Career tools (16 → 18)
- **VA Work Simulator:** 9 fictional client tasks (complaint reply, calendar across time zones,
  content calendar, sheet clean-up, lead research, captions, product listing, client update,
  portfolio case study). Brief, material, instructions, output, time, resources, a rubric checked
  on the device, a sample answer, the next lesson, and "Add to my portfolio (labelled as practice)"
  at 80% or more.
- **VA Task Help:** paste a client task or upload a PDF, DOCX or TXT. You get what the client wants
  in English and Tagalog, a to-do list, timing and time zones, words to know, steps, a sample
  workflow, common mistakes, questions to ask (and a ready message), and warnings about logins,
  one-time codes, money and private data. Plus "Check my draft". It does not read screenshots and
  says so; nothing pasted is saved.

## My journey (`/journey`)
- Preparation estimate in four parts (Learn, Build, Practise, Apply), labelled as a coaching
  estimate.
- "Your plan for this week": up to five steps from your niche, skill ratings, practice and goals.
- "Continue where you left off".
- One history of everything saved in the browser, with filters and delete per item (reports,
  answers, job goals and their saved resumes, simulator answers, portfolio items, applications,
  skill ratings, niche answers).
- The Progress Dashboard links to it.

## Other
- Privacy policy: what job goals, reports and simulator answers keep in the browser, and the
  opt-in masked resume.
- "16 career tools" → "18 career tools" on the plans page, FAQ, Academy and membership list.
- Tests: 28 new (38 files, 574 tests in total).
