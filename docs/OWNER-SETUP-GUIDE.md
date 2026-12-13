# Owner setup guide (v3.11.0)

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

For the site owner. It takes about 30–45 minutes. Until you finish, the site still works: lessons, career tools, the microphone test, the demo and the interview coach (quick check, and AI feedback while the Gemini key is set) all run without an account. Sign-up and Pro checkout stay switched off and say why.

Your site: **https://app.interviewmate-ai.workers.dev** (Cloudflare Workers, free plan, live since 2026-12-10). The old address https://interviewmate-v310.netlify.app still runs an older build without accounts, because Netlify's free credits ran out (`docs/CLOUDFLARE-DEPLOY.md`). If you add your own domain later, use it everywhere below.

> Never paste keys or passwords into the website, a chat or GitHub. Keys go only into **Cloudflare → Workers & Pages → app → Settings → Variables and Secrets → Add → Type: Secret**. Secrets are encrypted, nobody can read them back, and they stay through every deploy.

After every step that changes a setting, open **https://app.interviewmate-ai.workers.dev/api/setup-check**. It lists what is still missing, without showing any key.

---

## Step 1. Supabase: accounts and the database — done for you

Set up on 2026-12-10 through the owner's own Supabase and Netlify access tokens (saved in the Claude environment's secure settings, never in chat or in the code):
- A free Supabase project: **interviewmate**, Singapore region, project ref `umrsutazlzadchcqmsvo`, address `https://umrsutazlzadchcqmsvo.supabase.co`.
- `supabase/schema.sql` was run on it. All 7 tables have Row Level Security on, browsers cannot write payments, progress or referrals, and no browser can empty a table.
- **Authentication:** Site URL `https://app.interviewmate-ai.workers.dev`, Redirect URLs `https://app.interviewmate-ai.workers.dev/**` and `https://interviewmate-v310.netlify.app/**`, passwords need 8+ characters with letters and numbers (the same rule the site shows).
- **Confirm email is OFF for testing**, because Supabase's built-in email only reaches your own Supabase team, a few emails per hour. Anyone can register with any address while it is off. **Before launch:** turn on custom SMTP (**Authentication → Emails → SMTP Settings**, for example Resend or Brevo) and then turn **Confirm email** back on (**Authentication → Sign In / Providers → Email**).

## Step 2. Cloudflare: the Supabase values — done for you

- Public values (safe to be public, they are in the site code anyway) are in `wrangler.jsonc`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GEMINI_TIER=free`, `HOSTING=cloudflare`.
- Secrets set on 2026-12-10 as encrypted Worker secrets (never shown, never in Git): `SUPABASE_SERVICE_ROLE_KEY` (server only) and `QUOTA_SALT` (random text for the daily AI limits).
- The same five Supabase values are also in Netlify, for the old address. There, `SUPABASE_SERVICE_ROLE_KEY` is a normal variable because Netlify's Free plan has no secret variables.

**Checked live on 2026-12-10:** `/api/setup-check` shows "accountsReady": true, and a real test account was created, signed in, used the account features, then deleted (`docs/CLOUDFLARE-DEPLOY.md`, "Checked on the live site").

**Check:** `/api/setup-check` shows "accountsReady": true.

**Test accounts (phone is fine):**
1. Open the site → **Sign in / Register → Register**. Use your real email.
2. Try a weak password first: the meter should say "Too weak" and creating the account is refused with a reason.
3. Register with a strong password → you are signed in straight away (while Confirm email is off; with it on, open the confirmation email and it returns to the site, signed in).
4. Sign out → sign in again → close the browser, reopen → you should still be signed in.
5. **Forgot password** → the email link lets you set a new password.
6. Register again with the same email → it should say the email already has an account.
7. In the interview coach, answer one question → **Progress** should say "Scores are saved on this device and in your account". In Supabase → **Table Editor → interview_sessions** you should see one row (scores only; your answer text is not stored there).

## Step 3. PayMongo: Pro payments in TEST mode first

Use test mode until every check below passes. No real money moves in test mode.

1. dashboard.paymongo.com → make sure the **Test mode** switch is on.
2. **Developers → API Keys** → copy the **test secret key** (`sk_test_...`).
3. **Developers → Webhooks → Create webhook**
   - **URL:** `https://app.interviewmate-ai.workers.dev/api/paymongo-webhook`
   - **Events:** `checkout_session.payment.paid`, `payment.failed`, `payment.refund.updated`
   - Save, then copy the webhook's **signing secret** (`whsk_...`).
4. Cloudflare → Workers & Pages → **app** → Settings → Variables and Secrets → **Add**, each with **Type: Secret** (so they stay through every deploy):

| Name | Value |
|---|---|
| `PAYMONGO_SECRET_KEY` | `sk_test_...` |
| `PAYMONGO_WEBHOOK_SECRET` | `whsk_...` |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | `qrph` (add `gcash,paymaya` only if those are enabled on your PayMongo account) |

   Prices stay ₱399 / 30 days and ₱3,990 / 365 days unless you set `BILLING_PRO_MONTHLY_PHP` / `BILLING_PRO_ANNUAL_PHP`.
5. Click **Deploy** (Cloudflare applies the new values straight away; no rebuild needed). **Check:** `/api/setup-check` shows "paymentsReady": true and "paymentMode": "test".

**Test payments:**
1. Sign in → **Membership → Pro monthly** → you are sent to PayMongo's checkout page.
2. Pay with a PayMongo **test** method (test mode shows test options; nothing is charged).
3. Back on the site, **Membership** should show Pro as active with an end date within about a minute. (Pro is switched on only by the signed webhook, never by the return page.)
4. In PayMongo → **Developers → Webhooks → your webhook → Logs**, the event should show **200**.
5. Start another checkout and close it without paying → Pro must stay off. It shows as "not completed" in payment history after 24 hours.
6. Optional: refund the test payment in full → Pro ends for that period.

**Going live later:** switch PayMongo to live, create a **new** live webhook with the same URL and events, and replace both values with `sk_live_...` and the live `whsk_...`. Both must be live, or checkout is refused. Do one small real payment yourself first.

## Step 4. Gemini (AI coach): optional, needs your free key on Cloudflare

On Netlify the key came from Netlify's AI Gateway. Cloudflare has no such key, so on the live site the coach uses the **quick check** (it works, no AI) until you add one:
1. Open **aistudio.google.com** → sign in with Google → **Get API key** → **Create API key** (free).
2. Cloudflare → Workers & Pages → **app** → Settings → Variables and Secrets → **Add** → Type **Secret**, name `GEMINI_API_KEY`, paste the key → **Deploy**.
3. **Check:** https://app.interviewmate-ai.workers.dev/api/status shows "aiConfigured": true.

It runs on Google's **free tier**: limited requests per day, and Google may use free-tier prompts to improve its products. That is why the coach shows a notice first and removes contact details before sending. The site also caps AI use per visitor and per day (stored in Supabase).

Optional, only if you want resume/profile features or higher limits:
1. Google AI Studio / Google Cloud → turn on **billing** for the project that owns the key.
2. Read Google's terms for paid use.
3. Change `GEMINI_TIER` to `paid` in `wrangler.jsonc` and deploy again (or ask Claude).

Do not set `paid` without billing: it would not change how Google treats the data.

## Step 5. Phone checks only you can do

- **Microphone:** open the site on your phone → **Microphone test** → allow the mic → speak. Then the interview coach → **Answer** → mic button. (Automated tests cannot use a real microphone.)
- **Email:** the confirmation and reset emails arrive and are not in spam.

## If something does not work

| You see | Do this |
|---|---|
| "Account sign-up isn't connected yet" | Step 2 values missing, or you did not redeploy |
| "The database is from an older version" in setup-check | Run `supabase/schema.sql` again (Step 1.3) |
| No confirmation email | Step 1.5 (custom SMTP, or turn off Confirm email for testing) |
| Email link opens the wrong site | Step 1.4 Site URL and Redirect URLs |
| Paid but Pro not active | PayMongo webhook logs: 401 means wrong `whsk_` secret; 503 means a key is missing in Netlify |
| "AI coach is busy" or daily limit | Free-tier limit reached. The quick check still works. Try later, or Step 4 |

Variable reference: `docs/ENVIRONMENT-VARIABLES.md`. Known limits: `docs/KNOWN-ISSUES.md`.
