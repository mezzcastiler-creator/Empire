# Known issues and limits (v3.11.0)

> **Payments rows updated for v3.14** (GCash QR only, PayMongo removed). The full v3.14 list of remaining issues is in `docs/AUDIT-v3.14.md`.

> **Newer: v3.11.1 (live interview repair).** See `V3.11-FULL-REPAIR-REPORT.md`, `LIVE-INTERVIEW-TEST-REPORT.md`, `PRODUCTION-AUTH-PAYMENT-STATUS.md`, `PERFORMANCE-REPORT.md`, `OWNER-ACTIONS.md` and `CHANGELOG-v3.11.1.md`. This file is kept for history.

Honest list of what does not work yet, what is limited, and why. "Owner" means it needs the site owner; "Code" means a future code change.

## Blocked until the owner finishes setup

| # | Issue | Effect today | Fix |
|---|---|---|---|
| 1 | **Fixed 2026-12-10 on Cloudflare.** The live address is now https://app.interviewmate-ai.workers.dev (`docs/CLOUDFLARE-DEPLOY.md`). Sign-up, sign-in, account APIs and account delete were tested there with a real account. The old Netlify address still runs the older build without accounts (see 4a) | None on the Cloudflare address | Use the Cloudflare address |
| 2 | Confirm email is off for testing; Supabase's built-in email reaches only your own Supabase team | Anyone can register with any email address while it is off | Owner, before launch: custom SMTP, then turn Confirm email back on (`docs/OWNER-SETUP-GUIDE.md` step 1) |
| 2a | `SUPABASE_SERVICE_ROLE_KEY` is a normal Netlify variable, not a "secret" one | Netlify's Free plan does not allow secret variables. It is still server-only (no `VITE_` prefix; `tests/public-bundle.test.ts` checks the public code) | Owner, optional: after upgrading Netlify, tick "Contains secret values" |
| 3 | GCash payments are closed until an admin exists and `VITE_SUPPORT_EMAIL` is set (v3.14) | Members see "Pro payments open soon. Please don't send money yet." | Owner: `docs/QR-PAYMENTS.md`, sections 2 and 3 |
| 4 | No real GCash payment has been tested (live account tests passed on Cloudflare on 2026-12-10) | Code is covered by automated tests (SQL with a real Postgres engine, endpoint tests, browser tests), but no real money has moved. The 13-digit Ref. No. rule comes from public examples of GCash receipts, not from GCash documentation | Owner, if you choose: one real payment from a second account (`docs/QR-PAYMENTS.md`, section 4) |
| 4a | Netlify account credits are used up (no longer blocking: the site moved to Cloudflare) | New Netlify deploys are refused ("Skipped due to account credit usage exceeded"). Tried again twice on 2026-12-10: still refused. Credits reset on 2026-12-28. The live site runs commit `fee7ce7`, without the Supabase settings and without the fix that continues automatically after the AI notice (tap "Get feedback" again) | Nothing needed. Optional after 2026-12-28: redeploy Netlify too, or leave it as an old copy |

## Payments

| # | Issue | Notes |
|---|---|---|
| 5 | Every GCash payment is checked by hand | Pro switches on only when the owner approves at /admin. Members are told "usually within the day"; that depends on the owner checking every day |
| 6 | The QR is an InstaPay QR, so some bank apps can read it | Members are told to pay from GCash. A bank-app payment has a different reference: find it by amount and time, or ask the member |
| 7 | Payments approved before v3.14 can't be refunded one by one at /admin | Their days were combined into one legacy grant. Use the SQL in `docs/QR-PAYMENTS.md`, "Refunds" |
| 7a | Earlier PayMongo payments (before v3.14) | Shown in members' history as "Earlier card and e-wallet payments". Any refund for them is done in the PayMongo dashboard, if that account still exists |

## AI (Gemini)

| # | Issue | Notes |
|---|---|---|
| 8 | Free Gemini tier has daily limits set by Google, and the site has its own limits (40 coach requests per visitor per day, 1,000 AI requests per day for the whole site) | When a limit is reached the coach says so and offers the quick check. Limits can be changed with environment variables. No unlimited AI is promised |
| 9 | On the free tier Google may use prompts to improve its products | The coach asks first, removes emails, phone numbers and links, and never sends resumes or profiles. Resume/profile AI needs `GEMINI_TIER=paid` plus Pro |
| 10 | AI feedback can still be imperfect | The server rejects feedback that doesn't quote the answer and recomputes the score itself, but the wording of advice is AI-written. It is labelled "AI coach feedback" |
| 10a | Short provider/config hiccups can happen | Once, for a few minutes after a refused deploy, the coach said "not connected" although the key was set; it recovered by itself. The page falls back to the quick check and says so |
| 11 | The quick check is simple rules, not AI | It is labelled "Quick check (not AI)". It can misjudge unusual answers; it only quotes the person's own words |

## Interview coach

| # | Issue | Notes |
|---|---|---|
| 12 | Speaking an answer depends on the browser's speech recognition | Works best in Chrome (Android, desktop). Safari support is partial; Firefox has none. Typing always works. Not tested on real phones by automation |
| 13 | Answer text stays on the device | By design, only scores, the question and the top tip are saved to the account. Clearing browser data removes the answer texts (scores in the account remain) |
| 14 | History limits | 200 entries on the device; 1,000 per account. Past 1,000 the database refuses new rows and the newest scores stay on the device only (the app does not yet explain this; Code) |
| 15 | The coach's browser tests run as scripts during QA, not in CI | Unit and endpoint tests run with `npm test`. Adding a browser test runner to CI is a future step (Code) |

## Site and design

| # | Issue | Notes |
|---|---|---|
| 16 | Large JavaScript files (main bundle about 590 kB, 3D scene about 550 kB before compression) | The 3D scene and PDF tools load only when needed. Splitting the main bundle further would speed up the first visit on slow phones (Code) |
| 17 | The 3D pearl on the home page needs WebGL | Without it a CSS pearl is shown. Reduced-motion settings are respected |
| 18 | The site address contains "v310" | Cosmetic. Renaming the Netlify site changes the address; update Supabase URLs and the PayMongo webhook if you rename |
| 19 | Best-effort request throttling | Per-minute throttles are per server instance; daily limits use Netlify Blobs on Netlify and the Supabase table `ai_quota` on Cloudflare. Cloudflare has no per-function per-minute limit like Netlify's `rateLimit`. Good enough for a small site, not a hard security boundary |
| 19a | Cloudflare free-plan limits | 100,000 requests a day; the site files are served from Workers KV (100,000 reads a day; each page or file is one read, repeat visits mostly use the browser cache). Plenty for testing and a small launch; watch Workers & Pages → app → Metrics |
| 19b | Owner messages from the shared front end still say "Netlify" in a few places that only show when settings are missing (for example "Add the Supabase project URL … in your Netlify environment variables") | Only seen on a copy without Supabase settings, never on the live Cloudflare site, whose server-side setup check names Cloudflare | Code, low priority |

## Not production-ready yet

The site must not be called production-ready until items 1–4 are done and their live checklists pass. Everything that does not need those services has been built and tested; see `docs/PRODUCTION-QA-REPORT.md`.
