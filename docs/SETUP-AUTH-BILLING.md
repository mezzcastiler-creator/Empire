# InterviewMate AI — account and payment activation

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

This release includes the sign-in/register interface, Supabase Auth REST integration, PayMongo Hosted Checkout creation, signed webhook verification, membership lookup, referral-link capture, and server-side Pro content delivery. These services become live only after the site owner adds provider credentials and runs the database setup. The register form is intentionally hidden until Supabase is configured. Pro checkout is intentionally paused until Supabase and PayMongo are ready. The local live-interview coach works without a paid AI API; Gemini-powered generative answers are optional.

## 1. Create the Supabase project

1. Create a Supabase project and note its Project URL.
2. In **Project Settings → API**, copy the public `anon` key and the `service_role` key. Never put the service-role key in a browser variable or source file.
3. Open **SQL Editor** and run `supabase/schema.sql` (the whole file). It is safe to run again.
4. In **Authentication → URL Configuration**, set the Site URL to the final HTTPS website domain and add the preview/staging domains to Redirect URLs (for example `https://YOUR-DOMAIN/**` and `https://deploy-preview-*--YOUR-SITE.netlify.app/**`). Email confirmation and password-reset links return to these addresses.
5. For the first launch, enable email confirmation. Test registration, confirmation, sign-in, and sign-out.

## 2. Create and activate PayMongo

1. Create/verify the merchant account and complete the required business onboarding. PayMongo's current Philippine onboarding asks for a working business website before activation. The Netlify screenshot supplied for this project shows the app as private, so make the production site publicly accessible over HTTPS or connect a public custom domain before submitting it as the business website.
2. QR Ph is enabled by default after PayMongo account activation. Customers can scan it with participating bank and e-wallet apps; PayMongo lists GoTyme Bank, GCash, and Maya among the supported QR Ph issuers. This means those customers can pay through QR Ph even when separate GCash/Maya wallet buttons are not enabled.
3. **Important eligibility:** an Individual PayMongo account can request QR Ph only. Live API keys, separate GCash/Maya wallet buttons, cards, and direct online banking require an approved registered business type. PayMongo's current Philippines guidance also gives Individual accounts a 30-day registration window after activation; an account that remains Individual after the deadline may be disabled. Check the current PayMongo business-type requirements before relying on live payments.
4. In **Settings → Business Information**, complete the business-type upgrade if required. Then go to **Settings → Payment Methods** and request activation for each additional method you want to show. GCash and Maya requests are subject to provider approval; direct online banking methods may require manual activation.
5. In **Settings → Developers → API Keys**, create a test secret key first. Use a live key only after end-to-end testing and merchant approval.
6. In **Settings → Developers → Webhooks**, create a test-mode endpoint for your staging/test deploy and a separate live-mode endpoint for your production deploy. Each endpoint has its own signing secret. Add the appropriate endpoint secret as `PAYMONGO_WEBHOOK_SECRET` in that Netlify deploy context.
7. Add this endpoint URL:
   `https://YOUR-DOMAIN/api/paymongo-webhook`
8. Subscribe to `checkout_session.payment.paid`, `payment.failed` and `payment.refund.updated`. Only `checkout_session.payment.paid` can switch Pro on; `payment.failed` is only recorded in the member's payment history.
9. Hosted Checkout is configured from the server. The default payment method is `qrph`. To show additional methods, set `PAYMONGO_PAYMENT_METHOD_TYPES` to a comma-separated list of methods that are actually enabled for the merchant, for example:
   `qrph,gcash,paymaya,dob,brankas,card`
   The PayMongo method identifiers are `gcash`, `paymaya`, `qrph`, `dob`, `brankas`, and `card`. A method that is not enabled on the merchant account will not become available just because it appears in this setting.

## 3. Add Netlify environment variables

Set these under **Netlify → Site configuration → Environment variables**. Redeploy after changing them.

| Variable | Where it is used |
|---|---|
| `VITE_SUPABASE_URL` | Browser sign-in/register endpoint base URL |
| `VITE_SUPABASE_ANON_KEY` | Browser public Supabase key (safe to expose; protect data with RLS) |
| `SUPABASE_URL` | Server-side Supabase URL |
| `SUPABASE_ANON_KEY` | Server-side verification of signed-in users |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only subscription writes and membership reads; never expose |
| `GEMINI_API_KEY` | Optional server-only generative-AI key; keep it server-side |
| `GEMINI_TIER` | Set to `paid` only after paid Gemini is configured; `.env.example` defaults to `free` |
| `PAYMONGO_SECRET_KEY` | Server-only PayMongo test/live secret key |
| `PAYMONGO_WEBHOOK_SECRET` | Verifies signed PayMongo webhook requests |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | Optional list of methods enabled on the merchant account; default is `qrph` |
| `BILLING_PRO_MONTHLY_PHP` | Optional monthly price in whole pesos; default `399` |
| `BILLING_PRO_ANNUAL_PHP` | Optional annual price in whole pesos; default `3990` |

The `.env.example` file lists the variable names. Set `GEMINI_TIER=paid` only when a billing-enabled Gemini API key is configured. This is optional for Pro checkout; the local live-interview coach works without it. Pro generative-AI endpoints require both an active Pro membership and the paid Gemini tier. The unpaid Gemini tier is limited to synthetic demo content only: Google states that unpaid prompts/responses may be used to improve its products and may be reviewed by humans, and says not to submit sensitive, confidential, or personal information. Never send a learner resume or private interview profile through the unpaid tier. Never commit real values or paste secret keys into chat.

## 4. Membership and renewal behaviour

- **Free Preview** includes the first 3 Start Here lessons, one sample lesson per niche, 3 starter templates, one Practice Lab scenario, 3 Interview Gym questions, sample Original Classroom walkthroughs, the microphone hardware/speech test, and a fictional scripted interview demo.
- **Pro Career Studio** unlocks all 34 paths and 88 lessons, all 31 templates, the complete Practice Lab and Interview Gym, Client Launchpad, the full 88-lesson Original Classroom, cloud progress, and a live interview copilot with automatic question detection and local profile-based answer drafts. Paid Gemini can optionally add generative resume/job-fit analysis and enhanced answers.
- Public client code contains only the free lesson previews and course outlines. Full lesson bodies and full templates are held in `netlify/lib/academy` and returned by `/api/academy-content` only after server-side verification of an active Pro membership. The endpoint uses private/no-store responses and rejects inactive or unauthenticated requests.
- Pro Monthly is a prepaid 30-day period; Pro Annual is a prepaid 365-day period.
- QR Ph is a one-time payment. The customer renews manually when the prepaid period ends. This build does not pretend QR Ph supports automatic recurring debits.
- The PayMongo webhook is the source of truth. The success redirect only tells the user that the payment flow returned; it does not unlock Pro.
- Server-side Pro checks protect full Academy content and generative-AI endpoints. The Pro local live-interview coach can build evidence-based drafts in the browser without sending a real resume to an AI provider.
- Checkout readiness requires two services: (1) Supabase Auth/database and (2) PayMongo secret plus webhook signing secret. If either is missing, plan buttons remain disabled and the account screen shows the missing setup item. Paid Gemini is optional; without it, Pro members still receive the full Academy and local interview copilot, while generative AI enhancements remain unavailable.
- The webhook verifies `Paymongo-Signature` against the raw request body before parsing, checks the event mode, confirms a paid Checkout Session and expected amount, then calls an idempotent Supabase database function. Repeated webhook deliveries cannot extend the same payment period twice. A successful full refund of the latest membership payment marks that current membership period as cancelled; partial refunds do not automatically revoke access under the supplied policy.
- Referral links record the referring code at registration. Referral rewards/credits are intentionally not promised or granted yet; define the reward policy and abuse controls before launching incentives.

## 5. Required test checklist before public launch

- [ ] Register a new test account and confirm the email.
- [ ] Sign in, refresh the page, and confirm the session restores.
- [ ] Sign out and confirm protected checkout requires sign-in.
- [ ] Create a PayMongo test Checkout Session and verify the correct plan amount and allowed methods.
- [ ] Retry the same checkout attempt and confirm the same `Idempotency-Key` prevents duplicate Checkout Sessions.
- [ ] Complete a test payment using each enabled method.
- [ ] Verify the webhook signature and that Pro activates only after `checkout_session.payment.paid`.
- [ ] Replay the same webhook event and confirm the access end date does not extend again.
- [ ] Confirm unknown event types receive a 2xx response without changing membership.
- [ ] Send an invalid signature, wrong amount, wrong currency, or wrong mode and confirm access is not granted.
- [ ] Test cancellation, expired QR, payment failure, full and partial refund events, dispute handling, and support contact procedure.
- [ ] Switch to live keys only after merchant activation, legal/business details, pricing, refund policy, privacy policy, and support details are final.

## 6. Important production gaps to close

The code does not create your Supabase or PayMongo accounts, complete merchant verification, choose your legal business entity, set your final prices, configure a custom domain, or test real money. A production operator must complete those account-level steps. Add a refund/cancellation policy, Terms of Service, Privacy Notice, contact/support details, and a process for handling refunds and payment disputes before charging real customers.
