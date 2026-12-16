# InterviewMate AI v3.15: feature inventory, Final Round AI comparison and plan

Date: 13 December 2026. Starting point: v3.14.0 (live at https://app.interviewmate-ai.workers.dev).
v3.14.0 is v3.13.1 plus the GCash-only payment and refund fixes, so it is the right base: going back to
the v3.13.1 zip would undo those fixes, which this brief also asks for (section 15).

## How this was researched

- **Our site:** the source code (v3.14.0) and the live site (opened in a real browser on 13 December
  2026, signed out: home, /plans, /refunds, /admin at six widths).
- **Final Round AI:** **its website could not be opened from this work environment** (the network
  blocks finalroundai.com). Nothing below comes from inspecting their site directly. The comparison
  uses public search results that describe it: their own pages as indexed by search (interview
  copilot, interview debrief, screen help, blog posts about "Goals") and independent reviews
  (G2, Trustpilot, Techpoint Africa, Yahoo/CNET, Dataconomy, DEV). Their homepage video, layout and
  mobile experience still need a person to look at them.
- **Live production facts that limit what can work today:** AI (Gemini) is **not configured** on the
  live site (`/api/status`: `aiConfigured: false`). Every feature that needs AI falls back to the
  built-in, rule-based helpers, and says so. New features in this plan work without AI.

## What Final Round AI does (from public descriptions)

- Three-part loop: **Prepare** (create a Goal for a role and company with the job description,
  resume and supporting files) → **Perform** (live interview copilot, or a practice interview with an
  AI interviewer using the same Goal) → **Review** (an automatic debrief after each session).
- **Interview Copilot:** real-time suggestions on screen from the resume, job description and role,
  in a desktop app (macOS 14.4+, Windows). Reviews describe a "stealth" or discreet mode.
- **Practice Interview** (formerly AI Mock Interview): spoken rehearsal with an AI interviewer.
- **Interview Debrief:** generated automatically per session: key moments, answer quality, readiness.
- **Screen Help:** reads what is on screen during an interview (coding prompts, diagrams, charts)
  with screen-recording permission; solutions saved to the debrief.
- Also: resume builder/checker, auto-apply, question tools. Paid plans in USD with a limited free
  plan; live copilot needs a paid plan.

## Comparison

A = already exists and works · B = exists, needs improvement · C = missing, worth building ·
D = not suitable for InterviewMate

| Final Round AI feature | InterviewMate today | Class | Plan |
|---|---|---|---|
| Video-first homepage that shows the product | A watchable "live call" sample exists, but low on the page, 4 steps | B | Phase 1: move it to the top, 7 steps, captions, controls |
| Goals per job (JD + resume + files) | Interview setup takes a resume and job post for this visit only; nothing is kept | C | Phase 2: Job goal workspace (several goals, saved on the device) |
| Resume and JD-based questions | Yes, built on the device (`resumeQuestions.ts`), per visit | B | Phase 2: per goal, never mixed between goals |
| Practice interview with AI interviewer | Interview Coach: question bank + AI questions (when AI is on), typed or spoken answers, scores, better answer | B | Phase 3: VA roles, interview formats, follow-ups, adaptive difficulty |
| Automatic debrief | Short "session complete" list | B | Phase 3: full report, saved, compared with the last one |
| Interview history | Coach history on the device + score summary in the account | B | Phase 5: one history page with delete per item |
| Live copilot | Live Interview Copilot in the browser: hears the question, Tagalog meaning, simple lines from the profile, flags unsupported claims | A | Keep; state device limits clearly (below) |
| Stealth / discreet mode during real interviews | Not built | D | Not suitable: we do not build features meant to hide help from an employer |
| Screen Help reading the interview screen | Not built | D (as designed) / C (adapted) | Phase 4: **VA Task Help** for real VA work: paste instructions, upload a document or screenshot on purpose, get steps and a draft check |
| Coding / system design help | Not relevant to VA work | D | — |
| Resume builder / auto-apply | Portfolio Builder, Application Tracker, First Client Sprint, Job Safety Center | A | Keep; auto-apply is D (spam risk, scams) |
| Pricing: card subscriptions, free trial | GCash QR, prepaid 30/365 days, manual check | D | Keep GCash only (brief, section 15) |

**What InterviewMate has that Final Round AI does not:** a beginner VA Academy (34 paths, 88 lessons,
31 templates), 16 career tools (niche finder, skills assessment, planner, mock client projects,
onboarding simulator, communication studio, portfolio, tracker, job safety, sprint…), Tagalog
explanations, honesty checks on every suggested line, and peso pricing by GCash.

## Live copilot: device limits we must state

A web page can only hear audio the browser gives it: the microphone, or a shared **browser tab with
audio** on desktop Chrome/Edge. A phone browser cannot capture sound from another app such as Zoom.
We claim nothing beyond what is tested.

## Plan (phases)

1. **Homepage:** "From zero VA experience to client-ready." Start learning free / Watch how it works.
   The existing live-call sample, moved up and expanded to the seven steps in the brief.
2. **Job goal workspace** (`/goals`): several goals; each keeps its title, company, job post,
   resume, detected skills, notes/documents, practice questions made from *its own* job post and
   resume, its practice history, readiness and next steps. Saved on the device only (resumes are
   private; no account upload without a separate consent and database change).
3. **Mock interview:** 12 VA roles (10 from the brief + 2 existing), 7 formats, one question at a
   time, typed or spoken, follow-up questions, adaptive difficulty, optional Tagalog meaning,
   automatic debrief saved to history and compared with the previous one.
4. **VA Task Help** and **Work Simulator:** explicit paste/upload only; step-by-step guides, a draft
   checker; realistic client tasks with brief, resources, submission, checks, sample output.
5. **Career readiness + history** (`/journey`): lessons, skills, projects, portfolio, interviews,
   applications and goals in one view, a plan for the chosen niche and weak skills, and one history
   with delete per item.

Every phase: typecheck, build, tests, browser checks at 320–1440 px. No deploy without permission.
No new payment methods; GCash QR stays the only one. New features are free unless the owner decides
otherwise (making something Pro needs server-side protection and the owner's decision).

## Sources (Final Round AI, via search results)

- https://www.finalroundai.com/v2/interview-copilot
- https://www.finalroundai.com/interview-debrief
- https://www.finalroundai.com/screen-help
- https://www.finalroundai.com/blog/whats-new-interview-copilot
- https://www.finalroundai.com/blog/final-round-ai-pricing
- https://www.g2.com/products/final-round-ai/reviews
- https://techpoint.africa/guide/final-round-ai-review/
- https://tech.yahoo.com/ai/articles/ai-help-ace-job-interview-130002859.html
- https://dataconomy.com/tools/final-round/
- https://dev.to/finalroundai/i-reviewed-final-round-ai-for-technical-interviews-heres-what-actually-matters-in-2026-47gd
