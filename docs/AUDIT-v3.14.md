# InterviewMate AI v3.14.0: audit, GCash-only payments and launch readiness

Date: 13 December 2026. Starting point: v3.13.1 (commit `fe9fe90`, the build live at
https://app.interviewmate-ai.workers.dev). Work branch: `claude/tender-pascal-nsjhjx`.

**Status: live since 13 December 2026**, on the owner's go-ahead (section 12). `supabase/schema.sql`
was run on the production database first (no member, membership or payment row was changed), then
the site was deployed. Payments stay **closed** until an admin and a support email are added. Not
changed: sign-in settings, the GCash QR image and the account it pays. No real payment was made.

Short version of what changed (details below; changelog in `docs/CHANGELOG-v3.14.0.md`):

1. **PayMongo removed.** GCash QR is the only payment method. Old PayMongo keys left in the
   environment can no longer switch the site to PayMongo; the system check only warns about them.
2. **GCash flow rebuilt for beginners.** One QR, a name check (`ER**D F.`), 5 short steps, a 13-digit
   Ref. No. field with a numeric keyboard and a live counter. No screenshots. The GCash number is no
   longer printed on the page.
3. **The same Ref. No. rule everywhere**: hint, page, server, database and tests (13 digits; spaces
   and dashes removed).
4. **Admin page** at /admin: Waiting / Approved / Not approved / Refunded / All, search by Ref. No. or
   email, copy button, approve only after two confirmations, reject with a reason, record refunds.
   An admin cannot approve their own payment.
5. **Per-payment ledger of Pro days.** Each approved payment gives its own days. Refunding one
   payment removes only that payment's days (20 days left + 30 bought = 50; refund the 30 → 20 left).
6. **One price source.** Every screen reads prices from the server. "Most chosen" removed. Plans page
   explains Free vs Pro, duration, renewal, checking, end of access and refunds.
7. **Payments stay closed** until four things exist: accounts, the QR, an admin, and a public support
   email (`VITE_SUPPORT_EMAIL`).
8. **Account reliability:** a failed status check no longer shows "Free"; Pro switches on without a
   reload after approval.
9. **Beginner path:** a 7-step "Start here" from "what a VA does" to a practice client interview.

---

## 1. How this was checked

- Every finding below was checked against the v3.13.1 source code. File and line numbers refer to
  v3.13.1 (`git show fe9fe90:<file>`), not to the new files.
- Database behaviour was tested by running the real `supabase/schema.sql` on an in-process Postgres
  (PGlite) in `tests/billing-sql.test.ts`, including running the file twice on a database that already
  has members.
- Screens were checked in a real browser (Chromium via Playwright) on a local production build with a
  **mocked API** (fake member, fake payments, fake email `help@example.test`). No real Supabase, GCash
  or Cloudflare service was used.
- The GCash QR image was decoded locally to read what it contains (InstaPay P2P QR, bank code
  `GXCHPHM2XXX`, merchant name `ER**D F.`, no amount inside). It was not changed.

What was **not** tested: a real GCash payment, the real Supabase database, a deployed copy of v3.14,
real phones. These are owner steps (section 9 and 10).

---

## 2. Areas checked

| Area | Result |
|---|---|
| Payment method switching (PayMongo vs QR) | Fixed (H1) |
| GCash QR panel and steps | Rebuilt (M4, M5) |
| Ref. No. validation (hint, page, server, database) | Fixed (H2) |
| Duplicate / spam submissions | Already in the database (unique Ref. No., 3 waiting); added 10 a day per member (L2) |
| Amount and plan | Already set by the server; kept |
| Who can approve | Already admin-only in the database; added "not your own payment" (H3) |
| Admin page: filters, search, copy, confirm, history | Improved (M8) |
| Refunds and days of access | Rebuilt as a per-payment ledger (C1, N3) |
| Membership status in My account | Fixed false "Free" (H4) and refresh after approval (H5) |
| Prices on every screen | One server source (H6) |
| Plan cards and comparison table wording | Fixed (H7, H8, M1, N1) |
| Contact / support before taking money | Required now (C2) |
| Refunds, Terms, Privacy pages | GCash-only, how to ask for a refund (M7, M9); lawyer review still needed |
| System check (/setup-check) | GCash-only (M6) |
| Learning progress sync on sign-in | Fixed merge (M2) |
| Owner-facing text shown to members | Removed (N2) |
| Visitor IP on Cloudflare (rate limits) | Fixed (M3) |
| Beginner path on the home page | 7 steps (section 6) |
| Sign-up email confirmation / SMTP | Owner setting, not changed (section 9) |
| Security headers | Already set (`netlify.toml`, copied to `dist/_headers` for Cloudflare by `scripts/cloudflare-build.mjs`); unchanged |
| Secrets in the public site code | Already tested (`tests/public-bundle.test.ts`); still passes |
| Layout at 320–1440 px | No sideways scrolling on the checked screens (section 8) |

---

## 3. Findings

Priority: **Critical** = can lose a customer's money or paid access, or take money with no way to
reach us. **High** = wrong information about money or access, or a broken payment step.
**Medium** = confusing or weaker than it should be. **Low** = small.

### C1 · Critical · The refund instructions removed *all* of a member's paid days
- **Where:** `docs/QR-PAYMENTS.md` line 115 (v3.13.1): the refund SQL set the whole subscription to
  `inactive` with `current_period_end = now()`.
- **Problem:** a member's access was one end date with no record of which payment paid which days.
  Refunding one payment could only end everything.
- **Customer impact:** a member with 20 days left who bought 30 more, then got the 30 refunded, would
  lose the 20 days they had paid for.
- **Fix:** new ledger `membership_grants` (one row per approved payment, with its days) and
  `membership_refunds` (one row per refund, with a request id so the same refund can't be counted
  twice). Access is recalculated from the ledger (`interviewmate_recompute_membership`).
  New `interviewmate_refund_manual_payment` handles full and partial refunds. Members who already had
  Pro keep their exact end date (their days become one "legacy" grant). Refund button on /admin.
- **Why:** you asked for refunds that remove only the refunded payment's days, never by switching the
  whole membership off. Tested: 20 + 30 = 50, refund the 30 → 20; refund the older payment → the
  newer payment's days stay; partial refund; double refund refused; early renewal; yearly.

### C2 · Critical · Payments could open with no way for a customer to contact us
- **Where:** `src/components/LegalPage.tsx` `Contact()`; `netlify/functions/billing-plans.mts`
  (payments opened once accounts, QR and an admin existed).
- **Problem:** without `VITE_SUPPORT_EMAIL` the site had no contact at all, yet could accept money.
  The Refunds page said to "send your request" but not where.
- **Customer impact:** someone who paid the wrong amount, or whose payment was not found, had no one
  to ask.
- **Fix:** payments open only when a support email is set (`netlify/lib/payments.ts`,
  `gcashPaymentsStatus`). The email is shown in the GCash panel, payment history, Plans FAQ, Refunds,
  Terms and Privacy. Without it, every pay button says "Payments open soon" and the pages say
  "Please don't send money yet".
- **Why:** collecting payments needs a real contact first.

### H1 · High · PayMongo keys switched the site to PayMongo
- **Where:** `src/components/AccountCenter.tsx` lines 61–80 (`checkoutReady` wins over `useQr`);
  `netlify/functions/billing-plans.mts`; `netlify/functions/create-checkout.mts`,
  `paymongo-webhook.mts`, `netlify/lib/paymongo.ts`.
- **Problem:** if PayMongo keys were present, the QR was hidden and PayMongo checkout was used.
- **Customer impact:** members could be sent to a payment provider you no longer use.
- **Fix:** PayMongo code, routes (Cloudflare worker and Netlify) and database functions removed.
  `/api/billing-plans` always says `method: "gcash"`. Leftover keys only give a warning in
  /setup-check ("delete them"). Old PayMongo payment records are kept and still shown to their owner
  as "Earlier card and e-wallet payments".
- **Why:** you decided not to use PayMongo; leftover configuration must not bring it back.

### H2 · High · The Ref. No. rule was different in each place
- **Where:** hint said 13 digits; `shared/manual-pay.ts` line 55 accepted 6–32 letters/numbers; the
  database matched the 6–32 rule; the field opened a text keyboard (`QrPay.tsx` line 145).
- **Problem:** typos and non-GCash text were accepted, so the owner had to search for references that
  could never exist.
- **Fix:** one rule, `REFERENCE_DIGITS = 13`, in `shared/manual-pay.ts` (page and server) and in
  `interviewmate_submit_manual_payment` (database). Spaces and dashes are removed first. Numeric
  keyboard, "N of 13 numbers" counter, clear error messages.
- **Why the number 13:** GCash publishes no official format. Public examples of GCash receipts show
  13 digits (sources at the end). **The owner must confirm it with one real receipt** (section 9,
  step 4); changing it means editing 3 places together, listed in `docs/QR-PAYMENTS.md`.

### H3 · Medium · An admin could approve their own payment
- **Where:** `interviewmate_review_manual_payment` in `supabase/schema.sql` (v3.13.1) had no check
  that the reviewer is not the payer.
- **Fix:** the database refuses it (`own_payment`); /admin disables Approve with a note.
- **Why:** prevents giving yourself (or a shared admin account) Pro without a real payment check.

### H4 · High · "Free" was shown when the server could not be reached
- **Where:** `src/components/AccountCenter.tsx` lines 154–155 and 177: on any error, `setBilling(null)`,
  which the page shows as Free Studio.
- **Customer impact:** a paying member on a slow connection saw "Free" and might pay again.
- **Fix:** the last known status is kept; on failure the box says "We couldn't check your
  membership" with "Check again". Never falls back to Free.

### H5 · Medium · Approval did not show until the member reloaded
- **Where:** `AccountCenter.tsx` and `src/lib/useProAccess.ts` checked once.
- **Fix:** while a payment is waiting, My account checks every 30 seconds and when the tab comes back
  into view. When it turns approved: a notice ("Your GCash payment … was approved. Pro is on."), and
  every Pro lock on the site re-checks (`announceMembershipChange`).

### H6 · High · Some screens showed fixed prices instead of the server's prices
- **Where:** `src/components/PlansPage.tsx` line 31 (`plan.defaultPhp`), the home page plans, FAQ,
  Terms, Academy membership card.
- **Problem:** if the owner changed `BILLING_PRO_MONTHLY_PHP`, those screens still showed ₱399 while
  the payment asked for the new amount.
- **Fix:** `src/lib/siteInfo.ts` loads prices once from `/api/billing-plans` and every screen uses it.
  The amount saved for a payment is still set by the server only.

### H7 · Medium · "Most chosen" ribbon without data
- **Where:** `AccountCenter.tsx` line 452, `PlansPage.tsx` line 29.
- **Fix:** removed. The 30-day card keeps its colour as the default choice, with no popularity claim.
- **Why:** there is no sales data behind it.

### H8 · High · The comparison table implied a full 15-part guide for every niche
- **Where:** `src/lib/membership.ts` line 74 ("Full 15-part niche guides"). Only the Graphic Design
  VA guide exists (`guides: [GRAPHIC_DESIGN_GUIDE_FULL]`).
- **Fix:** row now reads "Full 15-part niche guide: Graphic Design VA", with a note that the other
  niches have lessons, not a full guide yet. Same wording in the Plans FAQ.

### M1 · Low · Lesson progress sync was listed as Pro only
- **Where:** `membership.ts` comparison row; `learner-progress` has no Pro check.
- **Fix:** shown as free with a free account. **Why:** it was understating what Free gives.

### M2 · Medium · Signing in replaced the progress saved on the device
- **Where:** `src/components/Academy.tsx` line 106: `setProgress(remote)`.
- **Customer impact:** lessons finished before signing in disappeared.
- **Fix:** `mergeProgress` keeps every lesson finished on either side.

### M3 · Medium · Rate limits on Cloudflare used a header Cloudflare doesn't set
- **Where:** handlers read `x-nf-client-connection-ip` (a Netlify header), e.g.
  `netlify/functions/billing-plans.mts` line 9. On Cloudflare it was missing (everyone shared one
  "unknown" limit) or could be sent by the visitor to dodge a limit.
- **Fix:** `cloudflare/worker.ts` overwrites it with Cloudflare's `cf-connecting-ip` before any
  handler runs. Tested with a spoofed header.

### M4 · Medium · The GCash mobile number was printed on the payment panel
- **Where:** `src/components/QrPay.tsx` line 125 ("Or send to GCash number …").
- **Fix:** removed (you asked for QR only). The number is no longer in the site code.
- **Note:** it is no longer on the live site (v3.14 is deployed), but it is still in git history.

### M5 · Medium · The QR also works in bank apps
- **Where:** the QR is an InstaPay person-to-person QR (decoded locally), so bank apps can read it,
  and it has no amount inside.
- **Impact:** a bank-app payment has a different reference, so it may not match.
- **Fix:** the steps say to pay from the GCash app and to type the exact amount. The QR is unchanged.

### M6 · Medium · /setup-check still checked PayMongo
- **Fix:** checks now: GCash QR image, payment tables in the database (`manual_payments`,
  `membership_grants`, `site_admins`), an admin exists, support email set, and a warning for leftover
  PayMongo keys. No secret values are ever shown.

### M7 · Medium · Pages mentioned Maya and bank QR payments
- **Where:** `LegalPage.tsx` lines 63, 70, 124; FAQ; home and plans copy.
- **Fix:** all say GCash only. Privacy notes that earlier card/e-wallet records are kept.

### M8 · Medium · Admin page had no search, no refund, no refunded view
- **Fix:** search by Ref. No. or email (cleaned on the server), Refunded and All tabs, Pro days and
  dates per payment, two confirmation boxes before Approve, reject with a reason the member sees,
  refund form. Admins are added only in the database (no sign-up button for admins).

### M9 · Medium · The refund policy did not say how to ask
- **Fix:** Refunds page: email the support address from your account email, include the Ref. No.
  (shown in My account → Profile & payments), say what went wrong; we reply by email; refunds go back
  by GCash. Explains what a full and partial refund does to access.
- **Owner decision still open:** a refund time limit (none is invented), and whether partial refunds
  remove any days (today: no, matching the existing policy).

### N1 · Low · Membership card said "One practice scenario"
- **Where:** `src/components/AcademyStudio.tsx` line 246. The free set has 2 scenarios
  (`FREE_STUDIO`). **Fix:** "2 practice scenarios".

### N2 · Low · Members saw owner setup text
- **Where:** `AcademyStudio.tsx` line 244 ("Once the site owner connects Supabase…").
- **Fix:** replaced with member-facing text.

### N3 · High (found while building the ledger) · Days added by hand in SQL would be lost
- **Problem:** a ledger recalculation would ignore days the owner added by editing `subscriptions`
  directly.
- **Fix:** `interviewmate_adopt_untracked_days` turns any such extra days into a "legacy" grant before
  every approval or refund. Tested; also tested that removing this protection makes the test fail.

### L2 · Low · Rate limits were in memory only
- **Problem:** the server's burst limit lives in one worker's memory, so it is best-effort.
- **Fix:** the database now also refuses more than 3 waiting payments and 10 submissions a day per
  member. **Recommended (owner):** a Cloudflare rate-limiting rule (section 9, step 7).

---

## 4. Files changed

**Removed:** `netlify/functions/create-checkout.mts`, `netlify/functions/paymongo-webhook.mts`,
`netlify/lib/paymongo.ts`, `tests/paymongo-webhook.test.ts`.

**New:** `netlify/lib/payments.ts` (when payments are open), `netlify/lib/support.ts` (support email),
`src/lib/siteInfo.ts` (server prices, open/closed, support email for every screen),
`tests/site-info.test.ts`, this file, `docs/CHANGELOG-v3.14.0.md`.

**Payments and membership:** `supabase/schema.sql`, `shared/manual-pay.ts`, `netlify/lib/plans.ts`,
`netlify/functions/billing-plans.mts`, `manual-payment.mts`, `admin-payments.mts`,
`billing-history.mts`, `netlify/lib/billing-history.ts`, `netlify/lib/setup-check.ts`,
`cloudflare/worker.ts`, `wrangler.jsonc` (comment only).

**Screens:** `src/components/QrPay.tsx`, `AccountCenter.tsx`, `AdminPayments.tsx`, `PlansPage.tsx`,
`Landing.tsx`, `landing/StartHere.tsx`, `landing/faq.ts`, `LegalPage.tsx`, `SetupCheck.tsx`,
`Academy.tsx`, `AcademyStudio.tsx`, `src/App.tsx`, `src/lib/membership.ts`, `src/lib/useProAccess.ts`,
CSS: `qr-pay.css`, `admin-payments.css`, `bright.css`, `landing/landing-v39.css`.

**Tests:** `billing-sql`, `qr-payments`, `qr-pay-ui`, `setup-check`, `payment-endpoints`,
`cloudflare-worker`, `site-info`.

**Docs:** `README.md`, `.env.example`, `NETLIFY-DEPLOY-README.txt`, `docs/QR-PAYMENTS.md` (rewritten),
`ENVIRONMENT-VARIABLES.md`, `CLOUDFLARE-DEPLOY.md`, `KNOWN-ISSUES.md`, `SECURITY.md`,
`PHONE-DEPLOYMENT.md`. Older setup guides that describe PayMongo got an "Outdated since v3.14" note
at the top (`SETUP-AUTH-BILLING`, `OWNER-SETUP-GUIDE`, `NETLIFY-TEST-GUIDE`, `OWNER-ACTIONS`,
`PRODUCTION-AUTH-PAYMENT-STATUS`, `NEXT-STEPS`, `OWNER-SETUP`). Old changelogs and reports are kept
as history.

**Version:** `package.json` and `package-lock.json` → 3.14.0.

---

## 5. Database migration

There is one file: `supabase/schema.sql`. The owner runs the whole file in Supabase → SQL Editor.
It is safe to run more than once (the tests run it twice).

What it does:
- **Adds** `manual_payments.refunded_php` and the `refunded` status.
- **Adds** tables `membership_grants` and `membership_refunds` (row-level security on; no browser
  access).
- **Backfills:** every member with active Pro gets one "legacy" grant ending on their current end
  date. Their end date does not change.
- **Replaces** the submit, review and list functions; **adds** refund, recompute and
  adopt-untracked-days functions. All are callable by the server only (revoked from `anon` and
  `authenticated`).
- **Drops** the three PayMongo database functions (code only).

What it does **not** do: delete or change any account, membership end date, payment, PayMongo record
(`payment_attempts`, `billing_events`) or profile. No table is dropped.

**Order:** run the SQL first, then deploy v3.14 (v3.14's server needs the new functions). The live
v3.13.1 keeps working on the updated database in between: its calls still match (the list function's
new search parameter is optional), and the only difference a member could notice is that a reference
that is not 13 digits is refused. The live site has no PayMongo keys (per `docs/CLOUDFLARE-DEPLOY.md`),
so dropping the PayMongo functions affects nothing there.

---

## 6. How it works now

### Member pays
1. Signs in (payments need an account).
2. Plans → "Get 30 days" or "Get 365 days". The price comes from the server.
3. GCash panel: save or scan the QR → check GCash shows `ER**D F.` → type the exact amount in GCash
   and pay → find the 13-digit Ref. No. on the receipt → type it and send.
4. The server checks: signed in, same site, known plan, amount = server price, 13 digits, not used
   before, fewer than 3 waiting, fewer than 10 today. **Sending never turns on Pro.**
5. My account shows "Waiting for our check". It checks again every 30 s while waiting.
6. Owner approves → Pro switches on everywhere, with a notice. Paying early adds the new days after
   the current end date.

### Owner checks
1. Opens /admin (only accounts listed in `site_admins`; others see "not an admin").
2. Waiting tab → for each payment, finds the same Ref. No. and amount in the GCash app history.
3. Ticks "I found Ref. No. …" and "I received exactly ₱…" → Approve and add N days. Or rejects with a
   reason the member sees.
4. Refund: send the money back from GCash first, then "Record a refund" on the payment. Full refund
   removes that payment's days only; partial refund keeps access unless days are entered.

### Sign-in
Unchanged in code. Email + password through Supabase. Confirm email is **off** in the Supabase
project (a testing setting from v3.11); see section 9, step 5.

### Beginner path (home page, "Start here")
Understand what a VA does (first free lesson) → find your niche (quiz) → learn the free tools →
do one practice project → turn it into portfolio proof → apply with the First Client Sprint →
practise a client interview (with a microphone test link). Progress is a simple "opened" mark on
the device. Same look as before.

---

## 7. Security summary

- Payment amount and plan days are set by the server; the page cannot change them.
- Every payment and admin action goes through the server with the member's sign-in token, a
  same-site check, and database functions that browsers cannot call.
- Only admins listed in the database can list, approve, reject or refund; not their own payments.
- Duplicate Ref. No. refused by a unique index; double approval and double refund do nothing.
- Each refund has a request id, so pressing twice records it once.
- No secret is sent to the browser (tested). Any old PayMongo secrets should be deleted (section 9).
- The GCash number is no longer printed. The QR itself, like any payment QR, shows the masked name
  `ER**D F.` and GCash's routing codes to anyone who scans it; that is how QR payments work.
- Cloudflare visitor IP is now the real one for rate limits.

---

## 8. Test results (actually run, 13 December 2026)

- `npm run verify` (typecheck + production build + all tests): **exit 0**.
  Typecheck clean. Build OK. **Test Files 37 passed (37), Tests 546 passed (546).**
  Before the changes: 37 files, 532 tests.
- Database tests (`tests/billing-sql.test.ts`, real schema on PGlite): 29 passed.
- Browser check (Chromium, local production build, mocked API) at **320, 360, 390, 768, 1024 and
  1440 px** on: /plans, /refunds, home "Start here", My account with the GCash panel open, /admin
  (with approve and refund forms open). Result: **no sideways scrolling on any of them, no page
  errors.** Screenshots looked right at 320, 360, 390, 1024 and 1440.
- Not run: real GCash payment, real Supabase, deployed site, real phones.

---

## 9. Owner-only steps (in this order)

1. ~~Run the database file~~ **Done 13 December 2026.** (If `schema.sql` changes again: Supabase →
   SQL Editor → paste all of it → Run.)
2. **Make yourself admin** (SQL in `docs/QR-PAYMENTS.md`, section 2). Never add an admin button.
3. **Set the support email**: in `wrangler.jsonc` → `vars`, add `"VITE_SUPPORT_EMAIL": "<your inbox>"`
   (it is public on the site, so use an inbox you are happy to show). It is needed at build time and
   at run time.
4. **Confirm the 13-digit Ref. No.** on a real GCash receipt you already have, or from one payment
   you choose to make. If it is not 13 digits, tell us before opening payments
   (`docs/QR-PAYMENTS.md` lists the 3 places).
5. **Email confirmation before a public launch** (Supabase, not changed by us):
   Authentication → Emails → SMTP Settings → add a sender (for example Resend or Brevo) → then
   Authentication → Sign In / Providers → Email → turn **Confirm email** on. Check that Site URL and
   Redirect URLs are the live address. Without this, anyone can register with any email address.
6. **If you ever added PayMongo secrets**, delete them from Cloudflare
   (`npx wrangler secret delete PAYMONGO_SECRET_KEY`, then `PAYMONGO_WEBHOOK_SECRET`) and Netlify, and
   disable any PayMongo webhook in the PayMongo dashboard. /setup-check warns if any are left.
7. **Recommended:** Cloudflare dashboard → Security → WAF → Rate limiting rules: e.g. `POST` to
   `/api/manual-payment` and `/api/admin-payments`, 10 requests per minute per IP, then block for
   10 minutes.
8. **Lawyer review** of Privacy, Terms and Refunds (section 11).
9. **Decide:** refund time limit (if any), whether partial refunds remove days, and the reply time you
   can keep (pages say "usually within the day").
10. ~~Deploy v3.14~~ **Done 13 December 2026.** After steps 2 and 3, redeploy (the support email is
    built into the site) and open /setup-check: every payment row should be OK.

---

## 10. Launch checklist

- [x] `schema.sql` run; /setup-check shows the payment tables OK (13 December 2026)
- [ ] Admin added; /admin opens for you, and shows "not an admin" for a second test account
- [ ] `VITE_SUPPORT_EMAIL` set and shown on /refunds
- [ ] /setup-check: "GCash payments: ready", no PayMongo warning
- [ ] 13-digit Ref. No. confirmed on a real receipt
- [ ] Custom SMTP on, Confirm email on, sign-up email arrives and returns to the site
- [ ] Prices on /plans match `BILLING_PRO_MONTHLY_PHP` / `BILLING_PRO_ANNUAL_PHP`
- [ ] Legal pages reviewed by a lawyer
- [ ] Cloudflare rate-limit rule added
- [ ] Real-device check below done

**Real-device check** (Android Chrome and iPhone Safari, one small phone, one tablet, one computer):
- [ ] Plans page: both prices, no sideways scrolling
- [ ] Get 30 days → GCash panel opens; "Save QR image" saves the picture
- [ ] In GCash: QR → Upload QR (or gallery icon) reads the saved picture and shows `ER**D F.`
      (check the exact GCash button names, which our steps mention)
- [ ] Ref. No. field opens the number keyboard; counter reaches "13 numbers. Looks right."
- [ ] Sending shows "Waiting for our check" in My account
- [ ] Approve from /admin on another device → within 30 s (or on returning to the tab) the member
      sees "approved, Pro is on" without reloading, and Pro lessons open
- [ ] Record a test refund on a test payment → only that payment's days are removed
- [ ] Refunds page shows the support email and the email link opens a mail app

No real payment is part of these checks unless you choose to make one.

---

## 11. Remaining issues and limits

| Issue | Who |
|---|---|
| The 13-digit rule comes from public receipt examples, not GCash documentation | Owner confirms (step 4) |
| Every payment is checked by hand; "usually within the day" depends on the owner | Owner |
| Bank apps can pay the InstaPay QR; their references differ | Find by amount and time, or ask the member |
| Payments approved before v3.14 are one legacy grant, so /admin can't refund them one by one | SQL in `docs/QR-PAYMENTS.md` |
| GCash number from v3.13.1 is still in git history (no longer on the live site) | Rewriting history is possible but disruptive; consider it public |
| Confirm email is off (anyone can register with any email) | Owner, step 5 |
| Legal pages are plain-language drafts, not reviewed by a lawyer. Sections that need one: Privacy (data protection rules that apply to you, keeping payment records, deleting accounts), Terms (limits of liability, governing law), Refunds (consumer rules) | Owner + lawyer |
| Refund time limit and partial-refund days not decided | Owner |
| Rate limits: in-memory burst limit plus database caps; a Cloudflare rule is stronger | Owner, step 7 |
| PayMongo secrets, if any were ever added, are unused but should be deleted | Owner, step 6 |
| Largest download pieces: PDF reader (loaded only for resume upload), 3D background, main code ~130 KB gzipped. Not changed | Later |

---

## Sources for the 13-digit Ref. No.

GCash does not publish the format. These public pages show 13-digit examples:
- https://techpilipinas.com/gcash-reference-number/
- https://philstarlife.com/news-and-views/633536-gcash-template-for-sale-viral
- https://imagetotable.ai/extract/gcash-screenshot
- GCash Help Center (where the Ref. No. is shown, no format): https://help.gcash.com/hc/en-us/articles/31316001083289

---

## 12. Deployment (13 December 2026)

Done on the owner's go-ahead ("deploy mo na at gawin live").

1. **Checked the production database first** (read-only): 1 account, 1 profile, 1 saved progress,
   0 memberships, 0 payments, 0 admins; v3.14 tables not present yet.
2. **Ran `supabase/schema.sql`** on the production database. Checked afterwards: the same 1 account,
   1 profile and 1 progress; new tables `membership_grants` and `membership_refunds` (empty, as no
   one had Pro); `manual_payments.refunded_php` added; the new refund, recompute and adopt functions
   exist; the PayMongo functions are gone; browsers (`anon`, `authenticated`) cannot call the payment
   functions or read the ledger.
3. **Deployed** with `npm run deploy:cloudflare-kv` (worker version
   `18532b9f-a21c-4026-aeff-465ea5e52b51`). From the cloud session this needs `NODE_USE_ENV_PROXY=1`.
4. **Checked the live site:**
   - `/api/billing-plans`: GCash only, ₱399 / ₱3,990, `ready: false`, no support email yet.
   - `/api/setup-check`: accounts OK, membership tables OK, GCash QR OK; missing: admin and support
     email (so payments are closed, as intended); no PayMongo warning.
   - `/api/create-checkout` and `/api/paymongo-webhook`: 404 (removed).
   - Home, /plans, /refunds, /admin, /setup-check and the QR image: 200. Security headers present.
   - Real browser on the live site (signed out) at 320, 360, 390, 768, 1024 and 1440 px for home,
     /plans, /refunds and /admin: no sideways scrolling, no page errors, no "PayMongo", "Maya" or
     "Most chosen" on those pages. /plans shows "GCash payments are not open yet. Please don't send
     money…".
   - Not checked live: signed-in screens, the GCash panel with payments open, /admin as an admin
     (no admin exists yet).

**To open payments:** steps 2 (admin) and 3 (support email) in section 9, then redeploy.
