# InterviewMate AI v3.5 — Career Studio redesign and account foundation

## Experience and design
- Rebuilt the home page with a vivid midnight/ultraviolet/cyan/coral brand, a 3D animated orb, floating learning cards, stronger typography, clearer career promise, and more useful sections.
- Added responsive design rules for desktop, tablet, and phone, plus reduced-motion handling.
- Updated the favicon and page metadata.

## Original VA education
- Expanded the Academy to 30 learning paths, 61 practical lessons, and 28 templates.
- Added specialist paths for graphic design, short-form video editing, podcast/YouTube operations, CRM/email marketing, WordPress support, course/community operations, research, travel concierge, recruitment/HR, marketplace/Amazon, AI workflows, and a zero-to-first-client roadmap.
- Replaced third-party YouTube embeds with an original animated scene-based classroom using InterviewMate-authored lesson content, practical tasks, quizzes, and optional browser text-to-speech narration, with a searchable walkthrough for each of the 30 learning paths.
- Added seven first-client interview questions to Interview Gym (22 questions total).
- Replaced the old fictional community-management demo profile with a beginner e-commerce practice-project profile that makes no paid-client claims.

## Accounts, referrals, and progress
- Added Supabase Auth registration, sign-in, session restoration, sign-out, and account UI.
- Added personal invite links and referral sign-up capture. Reward credits are not enabled.
- Added account-linked Academy lesson-progress sync through a server function and Supabase RLS schema.

## Payments and Pro access
- Added PayMongo Hosted Checkout session creation, server-side price validation, signature verification, paid-event validation, and an idempotent Supabase membership activation function.
- Added billing-status lookup and server-side Pro checks for real-resume AI generation and custom live-copilot suggestions.
- Added prepaid 30-day and 365-day plans with editable suggested prices (₱399 / ₱3,990).
- QR Ph is the default checkout channel; GCash/Maya/online banking require merchant eligibility and activation. QR Ph supports GoTyme and participating banks/e-wallets. GCash/QR Ph renewals are manual in this build.

## Important deployment note
Supabase and PayMongo integrations require owner-created accounts, environment secrets, SQL setup, merchant verification, webhook registration, and test-mode validation. No credentials are bundled. Live payments must not be enabled until the complete setup checklist passes.

## Existing interview features preserved
- Resume/job setup, privacy masking, profile review, role-fit analysis, and interview preparation.
- Live Interview Copilot, microphone test centre, question detection, confidence checks, transcript, manual question entry, auto/manual mode, and answer verification against resume evidence.
- A normal mobile website still cannot capture the internal audio stream of Zoom running in another Android app on the same phone. The browser listens to the device microphone only.
