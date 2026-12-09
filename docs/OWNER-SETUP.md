# Owner setup: accounts and payments (v3.8)

This page is for the site owner. Until these steps are done, the site still works: free lessons, the 16 career tools, the microphone test and the scripted demo all run without an account. The account dialog shows a setup notice instead of a sign-up form, and Pro checkout stays switched off.

**Never paste keys or passwords into the website, a chat or a public repository.** Keys go only into Netlify's environment variables.

Detailed provider notes (business-type rules, eligibility, launch checklist): `docs/SETUP-AUTH-BILLING.md`.

## 1. Supabase (accounts and membership database)

1. Create a Supabase project.
2. Open **SQL Editor** and run these two files, in this order. Both can be run again safely.
   1. `docs/SUPABASE-BILLING-SETUP.sql`
   2. `docs/SUPABASE-UPGRADE-v3.8.sql` (required: the v3.8 payment webhook calls functions that only this file creates)
3. **Authentication → URL Configuration**
   - Site URL: your final `https://` domain.
   - Redirect URLs: add `https://YOUR-DOMAIN/**` and your preview address, for example `https://deploy-preview-*--YOUR-SITE.netlify.app/**`. Confirmation and password-reset emails return here.
4. **Authentication → Providers → Email**: keep "Confirm email" on.
5. **Project Settings → API**: copy the Project URL, the `anon` public key and the `service_role` key.

## 2. PayMongo (Hosted Checkout)

1. Start in **test mode**. Create a test secret key in **Developers → API Keys**.
2. **Developers → Webhooks**: add `https://YOUR-DOMAIN/api/paymongo-webhook` and subscribe to:
   - `checkout_session.payment.paid` (the only event that can switch Pro on)
   - `payment.failed` (recorded in the member's payment history only)
   - `payment.refund.updated` (a full refund ends the Pro period it paid for; a partial refund does not)
3. Copy the endpoint's signing secret. Test and live endpoints have different secrets.
4. Payment methods: QR Ph works for Individual accounts. GCash, Maya, cards and online banking need the methods enabled on your merchant account first.

## 3. Netlify environment variables

**Site configuration → Environment variables**, then redeploy.

| Variable | Where it is used | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | Browser (sign-in forms) | No |
| `VITE_SUPABASE_ANON_KEY` | Browser (sign-in forms) | No (public by design, protected by RLS) |
| `SUPABASE_URL` | Server functions | No |
| `SUPABASE_ANON_KEY` | Server functions | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Server functions only (webhook, account delete) | **Yes. Never prefix with `VITE_`** |
| `PAYMONGO_SECRET_KEY` | Server functions only | **Yes** |
| `PAYMONGO_WEBHOOK_SECRET` | Server functions only | **Yes** |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | e.g. `qrph` or `qrph,gcash,paymaya,card` (only methods enabled on your account) | No |
| `BILLING_PRO_MONTHLY_PHP` / `BILLING_PRO_ANNUAL_PHP` | Prices, default 399 and 3990 | No |
| `GEMINI_API_KEY`, `GEMINI_TIER` | Optional AI answers. Real profiles need `GEMINI_TIER=paid` and active Pro | **Yes** (key) |

Anything that starts with `VITE_` ends up in the public JavaScript. Only the Supabase URL and anon key may start with `VITE_`.

## 4. Check it in a preview before going live

First open `https://YOUR-SITE/?setup-check` and press **Run the check**. It confirms the variables, the Supabase tables, sign-up settings and the PayMongo webhook for that exact address, and shows only ready or not ready, never a key. Simple Taglish steps: `docs/NETLIFY-TEST-GUIDE.md`.

Use a Netlify deploy preview with **test** keys:

1. Register with a real inbox, open the confirmation email, and check that you land back signed in.
2. Sign out and sign in. Use "Forgot your password?", open the email and set a new password.
3. Open **Membership → Get 30 days**, pay with a PayMongo test method, and watch the dialog say "Confirming your payment" until Pro switches on. Opening the success page alone must not switch Pro on.
4. In **Profile & payments**, check the payment appears with its reference number.
5. In PayMongo, resend the same webhook event and check the end date did not move.
6. Try a failed and a cancelled payment, and a refund. Check each shows correctly in the payment history.
7. Delete a test account from **Profile & payments → Delete my account**.

Switch to live keys only after all of this works, and only on the production deploy context.
