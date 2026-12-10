# Environment variables (v3.11.0)

Set these in **Netlify → Site configuration → Environment variables**, then run **Deploys → Trigger deploy → Clear cache and deploy site**. The `VITE_` values are read only when the site is built. Every other value is read by the server functions.

**Rules**
- Only variables that start with `VITE_` reach the browser. Never give a secret a `VITE_` name.
- Never paste a key into the website, a chat, an issue or the repository. Netlify is the only place for keys.
- The site checks itself: open `https://YOUR-SITE/api/setup-check` after each deploy. It reports what is missing without showing any value.

## Accounts (Supabase)

| Variable | Read by | Secret? | Value |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Browser (sign-up, sign-in, practice history) | No | Project URL, `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Browser | No: public by design, protected by Row Level Security | The `anon` / publishable key |
| `SUPABASE_URL` | Server functions | No | Same Project URL |
| `SUPABASE_ANON_KEY` | Server functions (checks a user's token) | No | Same `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server functions only: payment webhook, membership check, account delete | **Yes** | The `service_role` / secret key. **Never `VITE_`.** On Netlify's Free plan it cannot be marked secret (a paid feature); it is still server-only |

All five are needed before sign-up appears. `VITE_SUPABASE_URL` and `SUPABASE_URL` must be the same project; the setup check warns if they differ.

## Payments

**Pay by QR (v3.13)** needs no environment variables: the QR images are files in `public/pay/`, listed
in `shared/manual-pay.ts`, and the owner account is a row in the `site_admins` table. See
`docs/QR-PAYMENTS.md`. The two `BILLING_PRO_*` prices below apply to QR payments too.

**PayMongo** is optional. Leave its keys unset to use QR only. When both keys are set, the account
window uses PayMongo checkout instead of the QR panel.

| Variable | Read by | Secret? | Value |
|---|---|---|---|
| `PAYMONGO_SECRET_KEY` | Server: creates checkout sessions (optional) | **Yes** | Starts with `sk_test_` while testing, `sk_live_` when live |
| `PAYMONGO_WEBHOOK_SECRET` | Server: verifies the webhook signature (optional) | **Yes** | Starts with `whsk_`. Test and live endpoints have different secrets |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | Server | No | Default `qrph`. Comma list from: `qrph, gcash, paymaya, card, grab_pay, shopeepay, dob, brankas, billease`. Turn on only methods your PayMongo account has enabled |
| `BILLING_PRO_MONTHLY_PHP` | Server (QR and PayMongo) | No | Default `399` (30 days). Keep this equal to the price shown on the site |
| `BILLING_PRO_ANNUAL_PHP` | Server (QR and PayMongo) | No | Default `3990` (365 days) |

The secret key and the webhook secret must both be test or both be live. A mismatch is refused.

## AI (Google Gemini)

| Variable | Read by | Secret? | Value |
|---|---|---|---|
| `GEMINI_API_KEY` | Server | **Yes** | From Google AI Studio. Without it the coach uses the quick check and says so |
| `GEMINI_TIER` | Server | No | `free` (default) or `paid`. See the privacy note below |
| `GEMINI_MODEL` | Server | No | Optional. First model to try; the code falls back through newer and lighter models when one is busy |
| `GEMINI_THINKING_LEVEL` | Server: written answers | No | Optional: `minimal`, `low`, `medium`, `high` |
| `GEMINI_LIVE_THINKING_LEVEL` | Server: live interview helper | No | Optional, default `low` for speed |
| `GEMINI_COACH_THINKING_LEVEL` | Server: interview coach | No | Optional, default `low` |
| `AI_DAILY_LIMIT_PER_VISITOR` | Server | No | Default `150` AI requests per visitor per day (copilot tools) |
| `AI_DAILY_LIMIT_SITE` | Server | No | Default `1000` AI requests per day for the whole site, shared by every AI feature |
| `COACH_DAILY_LIMIT_PER_VISITOR` | Server | No | Default `40` coach requests per visitor per day |
| `QUOTA_SALT` | Server | Treat as secret | Any long random text. Used to hash visitor addresses for the daily limits |

**Privacy note: `GEMINI_TIER`**
- On the **free** tier, Google may use prompts to improve its products. So:
  - The interview coach works, but only after the person accepts a short notice, and the browser removes emails, phone numbers and links from the answer before sending it. The server refuses coach requests that skipped the notice.
  - Resume and profile features stay off. They need `GEMINI_TIER=paid` **and** a Pro membership.
- Set `paid` only when the API key belongs to a Google Cloud project with billing turned on, and after you have read Google's terms for paid use. Changing the word alone does not change how Google treats the data.

## Contact (optional)

| Variable | Read by | Secret? | Value |
|---|---|---|---|
| `VITE_SUPPORT_EMAIL` | Browser: Privacy, Terms and Refunds pages | No: it is shown on the site | The public email where learners send privacy questions and refund requests. Without it, those pages point to **My account** (where people can delete their account). PayMongo and the Data Privacy Act expect a real contact, so set it before taking live payments |

## Set automatically

| Variable | Notes |
|---|---|
| `VITE_APP_VERSION` | Taken from `package.json` at build time; shown in the footer |
| `VITE_PREVIEW` | Only for the static demo build. Leave unset on Netlify |
