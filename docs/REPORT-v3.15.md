# InterviewMate AI v3.15.0: report

16 December 2026. Branch `claude/tender-pascal-nsjhjx`. **Deployed on 16 December 2026** with the
owner's permission: Cloudflare worker version `201b7263-c284-4345-9c6c-858d32848f00` (see section 14).
The previous live version was v3.14.0 (`18532b9f-a21c-4026-aeff-465ea5e52b51`).
Change list: `docs/CHANGELOG-v3.15.0.md`. Plan and research: `docs/PRODUCT-PLAN-v3.15.md`.

## 1. Source audit

- **Base:** v3.14.0, which is the v3.13.1 source plus the GCash-only payment and refund fixes
  approved and deployed on 13 December. Starting again from the v3.13.1 zip would have undone those
  fixes, so the brief's "v3.13.1 is the source of truth" was honoured by building on top of it.
- **Inventory kept unchanged:** VA Academy (34 paths, 88 lessons, 31 templates; Pro content still
  served only by the server after a membership check), the 16 career tools, resume-based interview
  prep, the interview coach, the live interview copilot, Tagalog explanations, accounts, membership,
  the GCash QR flow, /admin, the entitlement ledger and refunds.
- **Production facts that shaped the work:** AI (Gemini) is not configured on the live site
  (`/api/status` → `aiConfigured: false`). So every new feature works with rules on the device and
  says so ("simple rules, not AI"). Nothing claims AI where there is none.
- **Database:** the practice table `interview_sessions` accepts only five question types and a
  fixed set of columns. The new formats are stored as one of those five types; job-goal links and
  format names stay on the device. So **no database change was needed**.

## 2. Final Round AI comparison

Their website could not be opened from this environment (the network blocks the domain), so it
was **not** inspected directly. The comparison uses public search results (their own indexed pages
and independent reviews), listed with sources in `docs/PRODUCT-PLAN-v3.15.md`. Nothing was copied:
no video, code, logo, graphics, testimonials or layout. Their homepage video and mobile layout still
need a person to look at them.

| Their feature | Class | What we did |
|---|---|---|
| Video demo on the homepage | B | Our own animated 7-step sample, built from our existing showcase |
| Goals per job | C → built | Job goal workspace (`/goals`) |
| Practice interview with AI interviewer | B → improved | 12 roles, 9 formats, follow-ups, adaptive level, Tagalog |
| Automatic debrief | B → built | Interview report, saved and compared |
| Interview history | B → built | My journey (`/journey`), delete per item |
| Live copilot | A | Kept; device limits stated plainly |
| Stealth / hidden mode | D | Not built, on purpose: we don't build help meant to be hidden from employers |
| Screen Help (reads the screen) | D as designed / C adapted | VA Task Help: paste or upload on purpose; never captures the screen |
| Auto-apply | D | Not built (spam and scam risk) |
| Card subscriptions | D | GCash QR only |

A = exists and works · B = exists, needed work · C = missing, worth building · D = not suitable.

## 3. Features preserved

All features in section 1's inventory work as before. Checked by the full test suite (which
includes the Pro-content bundle scan, payment endpoints, billing SQL, routes and page details) and
by opening the pages in a browser. Changes to existing screens:

- **Interview coach:** new options added around the existing flow; the existing roles keep their
  names (e.g. "General Virtual Assistant", "Social Media Manager"), so saved history still matches.
- **Home page:** the hero headline and buttons changed as the brief asks; the live-call sample was
  rebuilt in place ("improve it instead of creating a duplicate"); the old bento section became the
  four-step journey section. Dead CSS from the old showcase was removed.
- **Career tools:** 16 → 18; the texts that said "16" now say "18".
- **Start here:** the same 7 steps, now each with how to do it, a task and "done when". Step 4 opens
  the free Work Simulator instead of Mock Client Projects (which are partly Pro).

## 4. What is new, and why

| Feature | Why |
|---|---|
| Hero "From zero VA experience to client-ready." + "Watch how it works" | The brief's message; a beginner sees the outcome first and can watch before signing up |
| 7-step split-screen demo with captions and controls | Shows what the product does without a video file; labelled as a fictional sample; no sound, no autoplay with reduced motion |
| Job goals | Preparation for one job shouldn't mix with another; each goal keeps its own job post, resume, questions, practice and reports |
| Opt-in, masked resume per goal | Questions from the real resume help, but resumes are personal: saved only after a tick, masked first, device only |
| Interview formats, follow-ups, adaptive level | Real VA interviews include recruiter screens, discovery calls and rate talks; follow-ups are what real interviewers do |
| Interview report | One place to see what went well and what to practise next, compared with the last session |
| VA Work Simulator | Beginners need realistic practice with a clear "done" check before a client trusts them |
| VA Task Help | New VAs often don't understand client instructions; explains them in English and Tagalog and flags unsafe requests |
| My journey | One view of progress, a short plan, and real control: delete anything |
| Privacy policy update | The policy must describe the new data kept in the browser |

## 5. Status: completed, partial, proposed

**Completed (built, tested, checked in a browser):** everything in section 4.

**Partially implemented (and why):**
- *Voice answers in the mock interview* use the existing speech input; there is no spoken AI
  interviewer voice for the new formats (that needs AI or a voice service, which isn't configured).
- *Evaluation* of answers is the existing quick check (rules) unless AI is configured. Scores are
  labelled as coaching estimates everywhere.
- *VA Task Help* reads pasted text and PDF/DOCX/TXT files. **It does not read screenshots or
  photos**: that needs AI or OCR. The page says so and asks the user to type what the screenshot says.
- *Copilot (section 8):* unchanged in v3.15 apart from clearer device notes on the home page. The
  existing copilot already states that a phone browser can't hear another app such as Zoom.

**Proposed / deferred (with reasons):**
- *Sync job goals and reports to the account:* needs a database change and a separate consent for
  storing resumes on a server. Deferred until the owner decides.
- *Making some new features Pro:* an owner decision. If chosen, they must be protected on the server
  like the Academy content (not just hidden on the page).
- *Reading screenshots in VA Task Help:* needs AI with an explicit notice and consent.
- *A real homepage video:* would need recorded footage; the animated sample does the job without
  copyright or file-size issues.
- *Stealth mode, auto-apply:* not suitable (section 2).

## 6. Files

New: `src/goals/goals.ts`, `src/goals/goals.css`, `src/components/GoalWorkspace.tsx`,
`src/coach/formats.ts`, `src/coach/followup.ts`, `src/coach/debrief.ts`, `src/careers/simulator.ts`,
`src/careers/taskHelp.ts`, `src/careers/journey.ts`, `src/careers/practice.css`,
`src/components/WorkSimulator.tsx`, `src/components/TaskHelp.tsx`, `src/components/CareerJourney.tsx`,
`src/components/journey.css`, `src/components/landing/how-it-works.css`,
`tests/v315-features.test.ts`, `docs/PRODUCT-PLAN-v3.15.md`, `docs/CHANGELOG-v3.15.0.md`, this report,
`docs/previews/v3.15/*.jpg`.

Changed: `src/App.tsx` (routes, nav, wiring), `src/components/InterviewCoach.tsx`,
`src/coach/bank.ts`, `src/coach/history.ts`, `src/coach/cloud.ts`, `src/coach/coach.css`,
`shared/coach.ts`, `src/components/Landing.tsx`, `src/components/landing/LiveCallShowcase.tsx`,
`src/components/landing/StartHere.tsx`, landing CSS files, `src/components/CareerTools.tsx`,
`src/careers/catalog.ts`, `src/components/LegalPage.tsx`, `src/components/PlansPage.tsx`,
`src/components/Academy.tsx`, `src/components/landing/faq.ts`, `src/lib/membership.ts`,
`src/lib/routes.ts`, `shared/page-meta.ts`, `public/sitemap.xml`, `src/bright.css`,
`tests/career-tools.test.ts`, `package.json`, `package-lock.json`, `README.md`.

## 7. Database

**No changes.** No migration to run. Deleting one practice answer uses the existing policy
"Users can delete their own practice history" (in `supabase/schema.sql`, which was applied to
production on 13 December). A read-only check of the live policies on 16 December timed out twice,
so it was not re-confirmed today. If that delete ever fails, the answer is still deleted on the
device and the page says the account copy couldn't be reached.

## 8. Security and privacy

- No new server endpoints, keys or environment variables. No credentials in the front end.
- Nothing new is sent to an AI provider. Job posts, resumes, answers, task text and drafts are
  processed on the device.
- Resumes are saved with a goal only after an explicit tick, and masked first (name, emails, phone
  numbers, IDs, addresses, links).
- The one new network call (delete one answer from the account) uses the member's own session and
  row-level security, and only accepts an id matching `^[A-Za-z0-9_-]{8,64}$`.
- Stored data is read defensively (`cleanGoal` rejects bad ids, cuts long text, ignores unknown
  statuses). No `dangerouslySetInnerHTML` or `innerHTML` in the new code.
- VA Task Help warns about passwords, one-time codes, money requests, private data and requests to
  write fake reviews or impersonate someone.
- Payments: untouched. GCash QR stays the only method; prices, the QR image, the recipient and
  entitlements are unchanged. A test checks the new screens mention no other payment method.

## 9. Test results (run on 16 December 2026)

- `npm run typecheck`: passed, 0 errors.
- `npm run build`: passed. Main script 422.5 kB (133.4 kB gzip), up from 411.9 kB (130.4 kB gzip)
  in v3.14; the new pages load separately when opened. The "chunk larger than 500 kB" warning is the
  existing PDF reader.
- `npm test`: **38 files, 574 tests passed** (v3.14: 37 files, 546 tests). New tests cover job goals
  (skills, questions per goal, masking, readiness bounds, defensive loading, deleting one goal leaves
  the others), roles and formats, follow-ups, adaptive level, the report and its comparison, all 9
  simulator samples scoring 100% and empty answers scoring low, Task Help categories, warnings,
  deadlines and draft checks, the journey estimate staying within 0–100, the honesty labels, the new
  routes, and no new payment methods.
- `npm run verify`: passed (typecheck, build, tests).

No real payments were made and no production data was changed. Deployment happened afterwards, with
the owner's permission (section 14).

## 10. Mobile and desktop

A production build was opened in Chromium at **320, 360, 390, 768, 1024 and 1440 px** with fictional
data in the browser: home (hero, demo with step tabs, journey section, Start here), `/goals` (list
and a goal), `/coach`, `/journey`, the Work Simulator (task opened and checked) and VA Task Help (an
example explained).

- Horizontal overflow: **none** on any page at any width.
- Page errors and console errors: **none**.
- Found and fixed during this check: the new headline was cut off on phones ("From zero VA exp…")
  and ran under the orb at 1440 px. It is now three short lines that can wrap. Also fixed: the brand
  name ran under the Tagalog switch at 320–359 px (this was already the case on v3.14).
- Accessibility: tabs use `role="tab"` and `aria-selected`; toggles use `aria-pressed`; delete
  buttons have labels; details/summary for expandable parts; the demo has captions and doesn't
  autoplay with reduced motion; text inputs are 16 px so phones don't zoom.

## 11. Screenshots

In `docs/previews/v3.15/`: the hero and the how-it-works demo on desktop (1440) and phone (390).
Full-resolution screenshots of every new page were sent with this report.

## 12. Configuration still needed (owner)

1. ~~Deploy permission for v3.15.0~~: given and done (section 14).
2. **Payments** (from v3.14, still open): add at least one admin account and the support email
   (`VITE_SUPPORT_EMAIL`), or payments stay closed.
3. *Optional:* a Gemini API key, to turn on AI feedback and AI questions. Until then, the coach
   uses the quick check and says so.

## 13. Production readiness

Ready to deploy as a front-end update: no database migration, no new secrets. Rollback: redeploy
v3.14.0 (worker version `18532b9f-a21c-4026-aeff-465ea5e52b51`). New data lives only in each
visitor's browser, so a rollback loses nothing on the server.

## 14. Deployment (16 December 2026)

The owner approved the deploy. Commit `662e8d0` was built and published with
`npm run deploy:cloudflare-kv`.

- Cloudflare worker version: **`201b7263-c284-4345-9c6c-858d32848f00`** at
  https://app.interviewmate-ai.workers.dev (179 site files, 41 new or changed).
- No database change was needed. `supabase/schema.sql` has not changed since v3.14.0. That includes
  the "Users can delete their own practice history" policy, which was applied with v3.14.0.
- No secrets or settings were changed. `/api/status` still reports AI as not configured.
  `/api/billing-plans` still shows ₱399 for 30 days and ₱3,990 for 365 days, GCash only, and
  payments not ready (no admin and no support email yet).

Live checks after the deploy:

- These pages return 200 and serve the new bundle (`index-n5AVxqVe.js`): `/`, `/journey`, `/goals`,
  `/coach`, `/tools`, `/academy`, `/plans`, `/interview`, `/demo`, `/mic-test`, `/privacy`,
  `/terms` and `/refunds`. The sitemap lists 13 URLs, including `/journey`.
- Chromium was run against the live site:
  - Home was checked at 320, 390 and 1440 px.
  - `/journey`, `/goals`, `/coach` and `/plans` were checked at 390 px.
  - The Work Simulator and VA Task Help were opened from `/tools` at 390 px.
  - Every page showed its expected heading.
  - No page had horizontal overflow, page errors or console errors.
- No sign-ups, payments or other writes were made on the live site.

Rollback: redeploy v3.14.0 (commit `df7c7db`, worker version `18532b9f-a21c-4026-aeff-465ea5e52b51`).
