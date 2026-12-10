# Owner setup guide (v3.11.0)

For the site owner. It takes about 30–45 minutes. Until you finish, the site still works: lessons, career tools, the microphone test, the demo and the interview coach (quick check, and AI feedback while the Gemini key is set) all run without an account. Sign-up and Pro checkout stay switched off and say why.

Your site: **https://interviewmate-v310.netlify.app** (if you rename the site or add a domain, use the new address everywhere below).

> Never paste keys or passwords into the website, a chat or GitHub. Keys go only into Netlify's environment variables.

After every step that changes Netlify variables, open **https://interviewmate-v310.netlify.app/api/setup-check**. It lists what is still missing, without showing any key.

---

## Step 1. Supabase: accounts and the database (free plan is enough to start)

1. Go to supabase.com → **New project**. Name: `interviewmate`. Region: **Southeast Asia (Singapore)**. Save the database password somewhere safe (you will not need it in Netlify).
2. Wait until the project is ready, then open **SQL Editor → New query**.
3. Open the file `supabase/schema.sql` from this repository, copy **all** of it, paste it, press **Run**. It should end with "Success. No rows returned". You can run it again later; it is safe to repeat.
   - It creates: profiles, subscriptions, payment history, learner progress, interview practice history, with Row Level Security on every table.
4. **Authentication → URL Configuration**
   - **Site URL:** `https://interviewmate-v310.netlify.app`
   - **Redirect URLs:** add `https://interviewmate-v310.netlify.app/**`
   - Confirmation and password-reset emails send people back here. If this is wrong, the email link opens the wrong page.
5. **Email sending (important).** Supabase's built-in email only sends to members of your Supabase team and only a few emails per hour. Real users will not get the confirmation email. Choose one:
   - **Recommended:** **Authentication → Emails → SMTP Settings** → turn on custom SMTP (for example Resend, Brevo, or your domain's mail). Use a sender like `no-reply@yourdomain`.
   - **For testing only:** **Authentication → Sign In / Providers → Email** → turn off **Confirm email**. People can sign in right after registering. Turn it back on before you launch.
6. **Project Settings → API Keys**: copy
   - Project URL (`https://<ref>.supabase.co`)
   - `anon` / publishable key
   - `service_role` / secret key (**secret**: only for Netlify, never anywhere else)

## Step 2. Netlify: add the Supabase values

**Netlify → interviewmate-v310 → Site configuration → Environment variables → Add a variable**, one at a time:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (mark it as secret if Netlify offers the option) |

Then **Deploys → Trigger deploy → Clear cache and deploy site**. (`VITE_` values only take effect after a new build.)

**Check:** `/api/setup-check` should now show "accountsReady": true.

**Test accounts (phone is fine):**
1. Open the site → **Sign in / Register → Register**. Use your real email.
2. Try a weak password first: the meter should say "Too weak" and creating the account is refused with a reason.
3. Register with a strong password → open the confirmation email → it returns to the site, signed in.
4. Sign out → sign in again → close the browser, reopen → you should still be signed in.
5. **Forgot password** → the email link lets you set a new password.
6. Register again with the same email → it should say the email already has an account.
7. In the interview coach, answer one question → **Progress** should say "Scores are saved on this device and in your account". In Supabase → **Table Editor → interview_sessions** you should see one row (scores only; your answer text is not stored there).

## Step 3. PayMongo: Pro payments in TEST mode first

Use test mode until every check below passes. No real money moves in test mode.

1. dashboard.paymongo.com → make sure the **Test mode** switch is on.
2. **Developers → API Keys** → copy the **test secret key** (`sk_test_...`).
3. **Developers → Webhooks → Create webhook**
   - **URL:** `https://interviewmate-v310.netlify.app/api/paymongo-webhook`
   - **Events:** `checkout_session.payment.paid`, `payment.failed`, `payment.refund.updated`
   - Save, then copy the webhook's **signing secret** (`whsk_...`).
4. Netlify → Environment variables:

| Name | Value |
|---|---|
| `PAYMONGO_SECRET_KEY` | `sk_test_...` |
| `PAYMONGO_WEBHOOK_SECRET` | `whsk_...` |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | `qrph` (add `gcash,paymaya` only if those are enabled on your PayMongo account) |

   Prices stay ₱399 / 30 days and ₱3,990 / 365 days unless you set `BILLING_PRO_MONTHLY_PHP` / `BILLING_PRO_ANNUAL_PHP`.
5. Redeploy. **Check:** `/api/setup-check` shows "paymentsReady": true and "paymentMode": "test".

**Test payments:**
1. Sign in → **Membership → Pro monthly** → you are sent to PayMongo's checkout page.
2. Pay with a PayMongo **test** method (test mode shows test options; nothing is charged).
3. Back on the site, **Membership** should show Pro as active with an end date within about a minute. (Pro is switched on only by the signed webhook, never by the return page.)
4. In PayMongo → **Developers → Webhooks → your webhook → Logs**, the event should show **200**.
5. Start another checkout and close it without paying → Pro must stay off. It shows as "not completed" in payment history after 24 hours.
6. Optional: refund the test payment in full → Pro ends for that period.

**Going live later:** switch PayMongo to live, create a **new** live webhook with the same URL and events, and replace both values with `sk_live_...` and the live `whsk_...`. Both must be live, or checkout is refused. Do one small real payment yourself first.

## Step 4. Gemini (AI coach): already connected

`GEMINI_API_KEY` is already set and the coach gives real AI feedback (checked live on the v3.11.0 deploy). It runs on Google's **free tier**: limited requests per day, and Google may use free-tier prompts to improve its products. That is why the coach shows a notice first and removes contact details before sending.

Optional, only if you want resume/profile features or higher limits:
1. Google AI Studio / Google Cloud → turn on **billing** for the project that owns the key.
2. Read Google's terms for paid use.
3. Netlify → set `GEMINI_TIER` = `paid` → redeploy.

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
