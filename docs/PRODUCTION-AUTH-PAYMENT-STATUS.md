# Production auth and payment status (v3.11.1)

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

Production is **https://app.interviewmate-ai.workers.dev** (Cloudflare Workers, free plan). The old Netlify site (`interviewmate-v310.netlify.app`) still serves v3.10.1 and was not changed. Its build credits are used up until 28 Dec 2026.

Statuses: **PASS**, **FAIL**, **BLOCKED**, **NOT TESTED** only.

## Accounts (Supabase project `umrsutazlzadchcqmsvo`, the existing one; nothing new created)

| Check | Status | Evidence |
|---|---|---|
| Live `/api/setup-check` reports accounts ready | PASS | `accountsReady: true` (checked today, after the deploy) |
| Sign-in / register modal opens on the live site at 8 widths | PASS | Browser check today; the modal now loads on first use |
| Real sign-up, sign-in, billing status, learning progress, billing history and account delete on the live site | PASS | Done just before this mission with a test account. The account was deleted. The database then showed 0 test users, 0 orphan profiles and 0 quota rows. The auth code has not changed since. |
| Auth redirect URLs | PASS | The production domain was checked first (`app.interviewmate-ai.workers.dev`). No redirect setting was changed in this mission. |
| Row Level Security enabled on every table | PASS | Live query today: `ai_quota`, `billing_events`, `interview_sessions`, `learner_progress`, `payment_attempts`, `profiles`, `referrals`, `subscriptions` all have RLS on. |
| Users can read only their own rows | PASS | Policies exist on the 6 user tables. `ai_quota` and `billing_events` have no policy on purpose, so only the server (service role) can use them. Covered by `tests/billing-sql.test.ts`. |
| Supabase security advisor | PASS (2 notes) | INFO: "RLS on, no policy" for the two server-only tables (expected). WARN: leaked-password protection is off (owner setting, see `OWNER-ACTIONS.md`). |
| Service-role key never sent to the browser | PASS | It is only a Cloudflare secret. Public variables are only the Supabase URL and publishable key (`tests/cloudflare-worker.test.ts` checks the config). |
| Quota function callable only by the server | PASS | Checked before this mission: the anon key gets "permission denied". |

## Payments (PayMongo, test mode only)

| Check | Status | Evidence |
|---|---|---|
| Webhook signature check (HMAC), 5-minute window, test/live match | PASS | `tests/paymongo-webhook.test.ts` |
| Amount, plan and metadata checked; the same event applied once; failed and refund events | PASS | same |
| Pro is unlocked only by the verified webhook, never by reaching the success page | PASS | Unit tests. After paying, the account shows "Confirming your payment with PayMongo…" until the signed confirmation arrives. |
| Checkout and webhook against PayMongo (test mode) | **BLOCKED** | Missing: `PAYMONGO_SECRET_KEY` (`sk_test_…`) and `PAYMONGO_WEBHOOK_SECRET` (`whsk_…`) as Cloudflare secrets, and the webhook in the PayMongo dashboard |
| Live mode | NOT TESTED | Not wanted yet; real money is never used for testing |

Webhook URL to register in PayMongo (test mode):
`https://app.interviewmate-ai.workers.dev/api/paymongo-webhook`

Events: `checkout_session.payment.paid`, `payment.failed`, `payment.refund.updated`.

## AI (Gemini)

| Check | Status | Evidence |
|---|---|---|
| Free tier never receives a resume or personal profile | PASS | Server: `privacy_restricted` unless `GEMINI_TIER=paid`. Browser: the live screen asks for AI only when the server reports the paid tier. |
| Paid-tier live answers need an active Pro plan | PASS | `requireActivePro` in `copilot-suggest` |
| Daily AI limit, reset at 8 AM Philippine time | PASS | Unit tests. On Cloudflare the counter is stored in Supabase. |
| AI answers on the live site | **BLOCKED** | No `GEMINI_API_KEY` on Cloudflare. The site works fully with on-device answers, which are labelled as such. |

`GEMINI_TIER` was **not** changed to `paid` to hide warnings. It stays `free` until billing is enabled on a Gemini project and the owner decides to use it.
