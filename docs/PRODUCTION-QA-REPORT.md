# Production QA report: v3.11.0

> **Newer: v3.11.1 (live interview repair).** See `V3.11-FULL-REPAIR-REPORT.md`, `LIVE-INTERVIEW-TEST-REPORT.md`, `PRODUCTION-AUTH-PAYMENT-STATUS.md`, `PERFORMANCE-REPORT.md`, `OWNER-ACTIONS.md` and `CHANGELOG-v3.11.1.md`. This file is kept for history.

Date: 2026-12-10 · Branch `claude/bold-planck-36uecy` · **Live site: https://app.interviewmate-ai.workers.dev** (Cloudflare Workers, free plan; runs the latest code, B12 fix included).
Old address https://interviewmate-v310.netlify.app still runs commit `fee7ce7`: Netlify refused every later deploy because the account's free credits are used up, so the site moved to Cloudflare (`docs/CLOUDFLARE-DEPLOY.md`).
Backup of the previous source: git tag `backup/v3.10.1-before-production-repair` (local) and commit `586f1fe` on GitHub.

**Verdict: not production-ready yet.** Accounts now work on the live Cloudflare site and were tested there with a real account. Payments are blocked only by the owner's PayMongo test keys; the AI coach on Cloudflare needs the owner's free Gemini key (listed at the end with the exact missing items).

Labels: **PASS** = ran and passed · **FAIL** = ran and failed (none open) · **BLOCKED** = could not run; the missing item is named.

---

## 1. Bugs found

| # | Area | Bug | How it was found |
|---|---|---|---|
| B1 | Product | No interview coach: no role/type/difficulty questions, no answer evaluation, no learning center, no progress | Directive audit |
| B2 | Auth | Signing up with an email that already has an account looked like a success (Supabase returns a user with no identities) | Code audit + test |
| B3 | Auth | Supabase error codes reached people as raw text (e.g. `email_address_not_authorized`, rate limits) | Code audit |
| B4 | Auth | Only a length rule for passwords; no strength guidance; no name validation | Code audit |
| B5 | Database | Two SQL files that had to be run in order; an old unused payment function stayed in the database; the name from sign-up was not saved to the profile | Code audit |
| B6 | Setup check | `/api/setup-check` could not tell that the database was from an older version | Code audit |
| B7 | Design | Home hero, live-call showcase and footer were full dark sections (directive: bright, no all-dark sections) | Screenshot audit |
| B8 | Accessibility | Coach "You did well" heading green on mint was 4.2:1 (needs 4.5:1) | axe, browser QA |
| B9 | Accessibility | Coach page had no `<main>` landmark | Browser QA |
| B10 | Coach | Quick check scored a proper "Tell me about yourself" answer as off-topic (word overlap does not work for that question) | Browser QA screenshot review |
| B11 | Coach | Quick check told people to "add a tool or a number" when the answer already had both (generic advice) | Browser QA screenshot review |
| B12 | Coach | Accepting the AI notice closed it but did not send the answer; the person had to press again. Also the click event could be read as "notice accepted" for AI questions | **Live test on the deployed site** |
| B13 | Coach (phone) | Feedback header squeezed beside the score ring; tabs cut off; a single score drawn as one full-width bar | Phone screenshots |
| B14 | Docs | Owner setup still said "run these two files" after the SQL was merged | Doc review |

## 2. Bugs fixed

All 14 fixed and re-tested: B1 (new coach, below), B2–B4 (`src/lib/auth.ts`, `AccountCenter.tsx`), B5 (`supabase/schema.sql`), B6 (`setup-check.ts`), B7 (`landing-daylight.css`, `pearlScene.ts`), B8–B9, B12–B13 (`InterviewCoach.tsx`, `coach.css`), B10–B11 (`quickCheck.ts` + new tests), B14 (docs). During the design change the "Tagalog help" switch became unreadable on the new light hero; it was caught in screenshots and fixed before deploy.

## 3. Files modified

`.env.example`, `README.md`, `package.json`, `package-lock.json` (3.11.0), `docs/NETLIFY-TEST-GUIDE.md`, `docs/OWNER-SETUP.md` (now points to the new guide), `docs/PRODUCT-ROADMAP.md`, `docs/SETUP-AUTH-BILLING.md`, `docs/GEMINI-PRIVACY-AND-COST.md`, `docs/NEXT-STEPS.md`, `docs/PHONE-DEPLOYMENT.md`, `netlify/functions/status.mts`, `netlify/lib/setup-check.ts`, `src/App.tsx`, `src/bright.css`, `src/components/AccountCenter.tsx`, `src/components/Landing.tsx`, `src/components/landing/pearlScene.ts`, `src/lib/auth.ts`, `tests/auth-session.test.ts`, `tests/billing-sql.test.ts`, `tests/setup-check.test.ts`.

## 4. New files

- Coach engine (server): `netlify/functions/coach.mts` (POST `/api/coach`), `netlify/lib/coach.ts`, `shared/coach.ts`
- Coach app: `src/components/InterviewCoach.tsx`, `src/coach/{api,bank,cloud,history,quickCheck,tutorials}.ts`, `src/coach/coach.css`
- Home page: `src/components/landing/CoachTeaser.tsx`, `coach-teaser.css`, `landing-daylight.css`
- Database: `supabase/schema.sql`
- Tests: `tests/coach-endpoint.test.ts`, `tests/coach-quickcheck.test.ts`, `tests/payment-endpoints.test.ts`
- Docs: `docs/OWNER-SETUP-GUIDE.md`, `docs/ENVIRONMENT-VARIABLES.md`, `docs/KNOWN-ISSUES.md`, this report

Removed: `docs/SUPABASE-BILLING-SETUP.sql`, `docs/SUPABASE-UPGRADE-v3.8.sql` (merged into `supabase/schema.sql`).

## 5. Database changes (`supabase/schema.sql`, safe to run again)

- One file with all tables, policies and functions (profiles, referrals, subscriptions, billing_events, learner_progress, payment_attempts, payment and refund functions).
- `profiles.full_name`, filled from the sign-up name and kept in sync when the name changes; existing profiles are back-filled.
- Browsers can no longer insert, update or delete `profiles` rows (reads stay "own row only").
- New table `interview_sessions` (practice scores): Row Level Security so a person can read, add and delete only their own rows; no updates; no anonymous access; strict value checks; at most 1,000 rows per person; one row per practice attempt. The answer text is **not** stored.
- Old function `process_interviewmate_payment` dropped.

Tested by running the whole file twice on a real Postgres engine (PGlite) with Supabase-style roles: 16 tests PASS.

## 6. Authentication test results

| Test | Result | Notes |
|---|---|---|
| Error messages mapped to plain words (17 Supabase codes, 429, 5xx) | PASS | `tests/auth-session.test.ts` |
| Wrong password message | PASS | |
| Duplicate email detected (empty identities) | PASS | Switches to the sign-in tab |
| Email-confirmation flow returns "check your email", no session | PASS | |
| Client refuses bad name, bad email, weak password before sending | PASS | |
| Password strength labels | PASS | |
| Session survives refresh / network drop; redirect handling | PASS | `auth-session`, `auth-redirect` (16 tests total) |
| RLS: own rows only; browser cannot write profiles or billing | PASS | `tests/billing-sql.test.ts` |
| Live sign-up, signed in straight away, account APIs, account delete (Cloudflare, phone-size browser, 2026-12-10) | PASS | Account created through the site's own form; `/api/billing-status`, `/api/learner-progress`, `/api/billing-history` answered 200 for the new member; `/api/account-delete` removed it; no test users or orphan profiles left in the database |
| Live login after sign-out, password reset, persistence after closing the browser | **BLOCKED** | Not run yet on the live site (reset needs email delivery, below). Code paths covered by tests |
| Live email delivery to real users | **BLOCKED** | Missing: custom SMTP in Supabase (or "Confirm email" off for testing) |

## 7. Payment test results

| Test | Result | Notes |
|---|---|---|
| Webhook HMAC signature check, 5-minute window, test/live match, amount/plan/metadata checks, idempotency, failed and refund events | PASS | `tests/paymongo-webhook.test.ts` (13) |
| Webhook handler: valid event activates through the database function with the server key | PASS | `tests/payment-endpoints.test.ts` |
| Webhook: bad signature 401, missing header 401, duplicate not applied twice, database down 500 (so PayMongo retries), missing secret 503 | PASS | |
| Pro check: active passes; expired, cancelled, never paid, forged token and database failure are all blocked | PASS | |
| Billing status: expired shows inactive; active shows plan and end date | PASS | |
| Payment functions in SQL: activate once, extend on renewal, refunds end the paid period | PASS | `billing-sql` |
| Live: unsigned webhook on the real site is refused | PASS | 503 "Webhook service is not configured" (no keys yet, nothing processed) |
| Live: checkout without an account/setup is refused | PASS | 503 with a clear message; no fake success |
| Live test-mode checkout, webhook delivery, Pro activation, history | **BLOCKED** | Missing: `PAYMONGO_SECRET_KEY` (sk_test_), `PAYMONGO_WEBHOOK_SECRET` (whsk_), the PayMongo webhook at `https://interviewmate-v310.netlify.app/api/paymongo-webhook`, now at `https://app.interviewmate-ai.workers.dev/api/paymongo-webhook` |

Pricing unchanged: ₱399 / 30 days, ₱3,990 / 365 days.

## 8. Gemini test results

| Test | Result | Notes |
|---|---|---|
| Request validation, size limits, prompt rules (answer treated as data) | PASS | `tests/coach-endpoint.test.ts` (21) |
| Feedback without a real quote from the answer is rejected; score recomputed on the server; quotes checked | PASS | |
| Model fallback when busy, bad key, quota, refused or generic reply | PASS | |
| Endpoint: 503 without key, 403 cross-site, 400 without the notice, 200 with AI | PASS | |
| **Live** `/api/status` | PASS | `aiConfigured: true`, tier `free`, coach `ai: true`, `noticeRequired: true` |
| **Live** AI questions (Customer Support, behavioral, intermediate) | PASS | 3 role-specific questions in about 5 s, model `gemini-3.8-flash` |
| **Live** AI evaluation of a real answer | PASS | About 6.5 s. All 4 quotes are exact phrases from the answer; score 88 matches the server formula; STAR check correctly found the task missing; a better answer and next step were given |
| **Live** no notice → refused (400 `privacy_restricted`) | PASS | |
| **Live** cross-site request → 403 | PASS | |
| **Live** too-short answer → 400 with a clear message | PASS | |
| **Live** in the browser (phone size): notice shown before any AI call; email and phone removed before sending; person told what was removed; AI feedback quotes the answer | PASS | Request body contained `[EMAIL]` and `[PHONE]`, not the real values. On the live build the person must tap "Get feedback" once more after accepting the notice (B12; fixed in `27283bd`, waiting for deploy) |
| **Live** stability | Note | For a few minutes around 02:38 UTC, right after the refused deploy, `/api/coach` answered "not connected" while `/api/status` said connected. It recovered by itself; 5 later calls all returned AI feedback. The page fell back to the quick check and said so |
| Paid-tier features (resume/profile AI) | **BLOCKED** | Missing: billing on the Gemini project and `GEMINI_TIER=paid` (owner decision) |

## 9. Interview engine test results

| Test | Result | Notes |
|---|---|---|
| Question bank: 8 roles × 5 types × 3 levels, mixed sets | PASS | Browser QA |
| Quick check labelled "not AI"; every quote is the person's own words | PASS | `coach-quickcheck` (6) + browser check (3 of 3 quotes found in the answer, at 3 sizes) |
| Quick check: real intro scored relevant; story answer to "Tell me about yourself" flagged; no tip for things already present | PASS | Regression tests for B10, B11 |
| Feedback shows did well / improve (why, how) / wording fixes / better answer / next step | PASS | Browser QA and live AI |
| 12 lessons listed, each opens, "Practise this now" starts the exercise | PASS | 390 / 768 / 1440 |
| History and progress: saved, averages, strongest/weakest skill, next steps, delete | PASS | |
| Account sync of scores | PASS (code) / PASS (live: progress API answers for a signed-in member) | Saving a real score live not yet run |
| Microphone answers on a real phone | **BLOCKED** | Needs a physical phone; automation has no real microphone |

## 10. Build, browser and deploy results

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm test`: 23 files, 344 tests | PASS |
| `npm run build` | PASS (size warning for large files, see KNOWN-ISSUES #16) |
| Public bundle has no secret values | PASS (`tests/public-bundle.test.ts`; manual grep found only names in help text) |
| Coach browser QA at 390 / 768 / 1440: 51 checks (no sideways scroll, axe WCAG A/AA, console errors, flows) | PASS (51/51) |
| Home page axe WCAG A/AA, phone and desktop | PASS (0 violations) |
| Academy, Career tools, Membership, Account, Interview setup: axe at 1440 | PASS (0 violations) |
| Deploy to Netlify (`interviewmate-v310`), commit `fee7ce7` | PASS. Live bundle contains 3.11.0 |
| Deploy of commit `8e764da` (B12 fix + docs) | **BLOCKED**: Netlify refused it with "Skipped due to account credit usage exceeded". Missing: Netlify account credits |
| B12 fix verified locally in the browser (feedback and AI questions both continue after accepting the notice) | PASS |
| Supabase project `umrsutazlzadchcqmsvo` created (free, Singapore); `supabase/schema.sql` applied | PASS (7 tables, RLS on all; security advisor: only the expected "RLS on, no policy" note for the server-only billing_events) |
| Hardening on the real database: browsers lose write rights on learner_progress and referrals, and TRUNCATE everywhere | PASS (grants read back from the database; `tests/billing-sql.test.ts` fails without it, passes with it; 345 tests pass) |
| 4 public Supabase values set in Netlify | PASS (read back from Netlify) |
| Supabase Auth: Site URL, Redirect URL, 8+ character password with letters and numbers, Confirm email off for testing | PASS (set through the Supabase Management API with the owner's token; read back) |
| `SUPABASE_SERVICE_ROLE_KEY` copied from Supabase to Netlify without showing it | PASS (Netlify returned 201; only the key name and type were printed; temp files shredded). Saved as a normal variable: Netlify's Free plan refuses secret variables |
| Deploy on 2026-12-10, 05:03 UTC | **BLOCKED**: credits still used up. Netlify's account record says the next usage period starts 2026-12-28 |
| Deploy of commit `018c5ac` on 2026-12-10 | **BLOCKED**: "Skipped due to account credit usage exceeded". Live `/api/setup-check` still says the Supabase settings are missing, because Netlify applies new values only on a new deploy |
| Cloudflare worker: all 14 `/api` routes, same handlers (`tests/cloudflare-worker.test.ts`, 15 tests) and local `wrangler dev` smoke test | PASS |
| Deploy to Cloudflare Workers, worker `app`, files in Workers KV | PASS. Live at https://app.interviewmate-ai.workers.dev |
| Live home, deep link, security headers, unknown API 404, missing file 404 | PASS |
| Live `/api/setup-check` | PASS: `accountsReady: true`; `paymentsReady: false` (no PayMongo keys) |
| Daily AI limit function on the real Supabase (allows up to the limit, then refuses; public key refused) | PASS (test row deleted) |
| Live `/api/fetch-page` with a public page, and same-origin protection | PASS |
| Full suite after the move: 25 files, 367 tests | PASS |

## 11. Blockers

1. Supabase: no owner steps left for testing. Before launch: custom SMTP and Confirm email back on.
2. **PayMongo test keys and webhook** missing (webhook URL is now the Cloudflare one).
3. **Gemini key on Cloudflare** missing (optional): the coach uses the quick check until the owner adds a free key from Google AI Studio.
4. **Email delivery**: custom SMTP (or confirmation off for testing).
5. **Real-phone microphone test** needs a device.
6. Netlify credits are used up, but this no longer blocks anything: the live site is on Cloudflare.
7. Optional: paid Gemini (only for resume/profile AI).

## 12. Exact owner actions

Follow `docs/OWNER-SETUP-GUIDE.md`:
1. Supabase: done. Before launch: custom SMTP, then Confirm email back on.
2. Optional: Gemini key from aistudio.google.com → Cloudflare secret `GEMINI_API_KEY` (step 4).
3. PayMongo test mode: webhook `https://app.interviewmate-ai.workers.dev/api/paymongo-webhook` with events `checkout_session.payment.paid`, `payment.failed`, `payment.refund.updated` → add `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` as Cloudflare secrets (step 3).
4. Open `/api/setup-check` until `paymentsReady` is true, then run the test lists in the guide (or ask Claude to run the live payment tests).
5. Test the microphone on your phone.
