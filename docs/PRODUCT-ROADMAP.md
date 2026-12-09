# InterviewMate AI — production roadmap (v3.5)

This roadmap distinguishes implemented code from account-level tasks that still require the site owner and provider accounts.

## Shipped in v3.5
- Resume-based interview setup and preparation workflow.
- Device-microphone speech recognition with question detection and answer suggestions, subject to browser support and documented audio-source limitations.
- Simulated interview practice and microphone test center.
- VA Academy: 30 learning paths, 61 lessons, quizzes, and 28 copyable templates.
- Practice Lab with six fictional client-work simulations.
- Interview Gym with 22 guided questions, including a first-client interview category.
- Client Launchpad for service-offer, outreach, and concept-portfolio drafts.
- Original visual lesson walkthroughs with optional browser text-to-speech narration.
- Supabase Auth REST client, session restoration, referral-link capture, and learner-progress sync code.
- PayMongo Hosted Checkout creation, webhook signature verification, and idempotent membership activation code.
- Responsive design system for desktop, tablet, and phone, with reduced-motion support.

## Requires owner configuration and end-to-end testing

### 1. Authentication and learner data
- Create a Supabase project, configure email confirmation and redirect URLs, and add public/client and server-only environment variables.
- Run `docs/SUPABASE-BILLING-SETUP.sql` to create profiles, referrals, subscriptions, learner progress, billing events, RLS policies, and the atomic payment-activation function.
- Test registration, email confirmation, sign-in, refresh, sign-out, and access from more than one device.
- Add password reset and account deletion UX before a broad public launch.
- The current cloud sync covers Academy lesson progress. Launchpad form drafts and interview transcripts are not synced.

### 2. Payments and subscription entitlements
- Complete PayMongo business verification and activate the desired channels. GCash, Maya, cards, and direct online banking may require approval. QR Ph can be scanned using participating bank/e-wallet apps, including GoTyme.
- Register the HTTPS webhook `/api/paymongo-webhook` for `checkout_session.payment.paid` and store its signing secret in Netlify.
- Test each enabled payment channel, invalid signatures, wrong amount/currency, test/live mode mismatch, duplicate webhook delivery, cancellations, QR expiry, refunds, and disputes.
- Pro access is prepaid for 30 or 365 days; GCash/QR Ph renewals are manual. Do not claim automatic recurring GCash/QR Ph debits.
- Set final prices, tax treatment, refund/cancellation terms, support contact, Terms of Service, and Privacy Notice.
- Server-side Pro checks currently protect real-resume AI generation and custom live-copilot suggestions. Academy lessons, practice scenarios, templates, and Client Launchpad are free in this build. Add server-side checks before introducing any additional paid-only API or content route.

### 3. Referral programme
- Referral codes and referred sign-ups are recorded.
- Decide whether referrals earn credits, discounts, or no reward. If rewards are introduced, add clear terms, abuse detection, refund reversal, and payout/accounting rules first.

### 4. AI and live-interview reliability
- Keep the existing free/demo privacy gate. Enable real-profile AI only after provider billing and privacy terms have been reviewed.
- Add per-account AI quotas and account-based usage monitoring after auth is configured.
- Measure real Gemini latency and recognition accuracy using synthetic test profiles; never log resumes, transcripts, or answer text.
- A normal mobile website cannot capture the audio stream from a separate Zoom app on the same Android device. A second device or a supported desktop/tab-audio architecture is required.

### 5. Launch quality
- Test current Android Chrome, iOS Safari, desktop Chrome/Edge, and tablet widths.
- Add end-to-end tests for auth, progress sync, checkout, webhook renewals, cancellation, refund, and access revocation.
- Add monitoring, backups, incident response, support and account deletion processes, and a staging environment.

## Recommended finalisation order
1. Connect Supabase and run the supplied SQL.
2. Test sign-up, login, session restoration, referrals, and progress sync.
3. Connect PayMongo test keys and register the signed webhook.
4. Test all payment channels and duplicate-event handling.
5. Confirm Pro entitlements, cancellation/refund process, legal pages, and support contact.
6. Switch to live payment keys only after the full checklist passes.

Do not mark the service commercially launched until the live provider integrations and end-to-end tests pass.
