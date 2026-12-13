# Owner actions (v3.11.1)

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

Only you can do these: they need your accounts, keys or a real phone. Nothing here was done for you, and nothing was bought or switched on.

## 1. Test on a real Android phone (10 minutes, free) — most important
Browser automation can't prove that a real microphone works. Follow the steps at the end of `LIVE-INTERVIEW-TEST-REPORT.md` and write PASS or FAIL next to each step, with the phone model and Chrome version.

## 2. PayMongo test mode (free, no real money)
1. In the PayMongo dashboard, switch to **Test mode**.
2. Copy the test secret key (`sk_test_…`).
3. Add a webhook:
   - URL: `https://app.interviewmate-ai.workers.dev/api/paymongo-webhook`
   - Events: `checkout_session.payment.paid`, `payment.failed`, `payment.refund.updated`
4. Copy the webhook's signing secret (`whsk_…`).
5. In Cloudflare go to **Workers & Pages → app → Settings → Variables and Secrets** and add two **Secrets**:
   - `PAYMONGO_SECRET_KEY` (the `sk_test_…` key)
   - `PAYMONGO_WEBHOOK_SECRET` (the `whsk_…` secret)
6. Open `https://app.interviewmate-ai.workers.dev/api/setup-check` and check that `paymentsReady` is `true`.
7. Buy Pro with a PayMongo **test** card. Pro should switch on within seconds, only after the webhook arrives.

Never paste these keys into a chat, an email or the code.

## 3. Gemini AI (optional)
- **Free key** (aistudio.google.com): add it as the Cloudflare **Secret** `GEMINI_API_KEY`.
  - This turns on the AI interview coach and the fixed demo.
  - Resumes and personal profiles are still **not** sent to the free tier. Live answers stay on-device, labelled "Quick answer · made on this device, not AI".
- **AI-enhanced live answers from a person's own resume** need billing turned on for the Gemini API project.
  - Only after that, set the variable `GEMINI_TIER` to `paid`.
  - Paid usage costs money per request, so set a budget alert in Google Cloud first.
  - Don't set `paid` just to hide a warning: the app relies on it to decide where personal data may go.

## 4. Supabase: leaked-password protection
The Supabase security advisor warns that **leaked-password protection is off**. You can find it under **Authentication → Providers/Policies → Password security** (or in the advisor's link). Check whether your Supabase plan includes it before turning it on.

## 5. Netlify (old site)
`interviewmate-v310.netlify.app` still runs v3.10.1. Its build credits are used up until 28 Dec 2026. Choose one:
- Keep it as an old copy.
- Point people to the Cloudflare site.
- After 28 Dec, redeploy it from this branch.

No Netlify deploy was triggered in this mission.

## 6. Custom domain (optional)
If you buy a domain, add it to the Cloudflare worker. Then add it under Supabase **Authentication → URL configuration** (Site URL and redirect URLs), and update the PayMongo webhook URL.
