# INTERVIEWMATE AI (v3.6)

**The VA Career Studio — Learn. Build. Get hired.**

InterviewMate AI combines an original beginner-friendly VA academy with practical portfolio work, first-client interview preparation, and an evidence-based live interview copilot. The teaching path is designed to take a learner from choosing one service to completing realistic practice work, presenting honest proof, and approaching suitable clients.

## What's new in v3.6

- A full visual identity refresh: midnight navy, ultraviolet, electric cyan, coral, richer typography, animated 3D orb, floating learning cards, and responsive home sections.
- A new beginner-to-first-client roadmap, with original niche courses and tool-focused practice.
- Original Classroom replaces the two third-party YouTube embeds. Each visual walkthrough is built from InterviewMate lesson content and includes scene navigation, an exercise, a knowledge check, and optional browser text-to-speech narration. It is an original narrated visual lesson, not a pre-recorded human video.
- First Client Interview category added to Interview Gym, covering beginner positioning, lack of paid experience, first tasks, tool choices, scoping/pricing, revisions, and questions to ask the client.
- Fictional demo candidate replaced with a beginner e-commerce practice-project profile. It does not reuse a real user's resume or claim paid client history.
- Supabase email/password registration and sign-in interface, session restoration, referral-link capture, and account-linked Academy progress sync.
- PayMongo Hosted Checkout server function, signed webhook verification, idempotent Supabase membership activation, and billing-status endpoint.
- Responsive styles for desktop, tablet, and mobile, plus reduced-motion support.

- A dedicated **Start Here: Zero to Your First VA Client** course with 18 ordered lessons for learners with no prior VA knowledge. It starts with the role, device and internet requirements, free tools, digital basics, niche practice, portfolio, applications, interviews, scope, onboarding, and a realistic 30-day plan.
- Every learning path now has a visible niche starter kit: tools, first practice project, portfolio proof, and client-readiness checks.
- Lessons now include guided steps, tool lists, expected deliverables, quality checks, a saved practice workspace, and a knowledge check before completion.
- The Original Classroom now lets learners choose **all 88 lessons**, not only the first lesson in each path. Each walkthrough shows its tools, steps, and practice output, with optional browser narration.
- Added three specialist paths: Event & Webinar Operations, Customer Success & Client Onboarding, and Accessible Documents & Formatting.
- Added a beginner glossary, first-week setup checklist, and first-client interview cheat sheet to the Template Vault.
- Replaced the confusing free-Gemini error path with a **private local profile organiser, local interview-prep pack, and local live-question coach**. Free mode does not call Gemini for personal resume analysis or custom interview questions. Local drafts are clearly labelled and must be checked by the learner.
- Improved speech-fragment detection so incomplete recognition such as a cut-off phrase waits for confirmation. Added a visible auto-generate toggle for high-confidence questions.
- Added a mobile navigation menu and a visible Plans button so Academy, Interview Setup, Membership, Microphone Test, and Account remain reachable on phones. Improved lesson and membership typography for smaller screens.

## v3.6 learner and owner guides

- [Features and why they were added](docs/FEATURES-AND-WHY-v3.6.0.md)
- [v3.6.0 change log](docs/CHANGELOG-v3.6.0.md)
- [Phone deployment guide](docs/PHONE-DEPLOYMENT.md)
- [Responsive layout review previews](docs/previews/) — static CSS layout checks, not a deployed live app.

## VA Academy (v3.6)

- **34 learning paths and 88 practical lessons**, including core VA foundations, Executive Assistant, customer support, social media, e-commerce, real estate, lead generation, project coordination, bookkeeping support, medical admin basics, email marketing, automation, graphic design, short-form video editing, podcast/YouTube operations, CRM/email, WordPress, course/community support, research, travel concierge, recruitment/HR, marketplace support, and a first-client roadmap.
- **31 copyable templates** in a searchable Template Vault.
- Practice Lab with six fictional client-work scenarios and decision feedback.
- Interview Gym with **22 guided questions** across beginner, tools/workflow, behavioural, client scenarios, freelance/client calls, and first-client interviews.
- Client Launchpad for service-offer, outreach, and concept-portfolio drafts.
- Ten-item client-readiness checklist and a 30-day starter roadmap.
- Original Classroom with 88 guided visual walkthroughs (one per lesson), searchable by niche, and optional browser voice narration.
- Free Studio plus Pro membership options. Suggested starting prices are ₱399 for 30-day access and ₱3,990 for 365-day access; these can be changed in Netlify environment variables.
- Academy progress remains available locally and can sync to a signed-in account after Supabase is configured.
- Role boundaries are included for finance, medical, real-estate, privacy, and customer-support work. See `docs/ACADEMY-STUDIO.md`.

## Account, referral, and payment status

The code now includes:
- Supabase Auth REST integration for registration, sign-in, session restore, and sign-out.
- Referral links and referral-code capture at registration. The referral table records sign-ups; no reward or cash-credit programme is enabled until its rules and anti-abuse controls are approved.
- Supabase learner-progress storage with per-user access checks.
- PayMongo Hosted Checkout session creation from the server, not the browser, with per-attempt idempotency keys.
- Server-side Pro entitlement checks for real-resume AI generation and custom live-copilot suggestions; the private local practice remains available without a subscription; generative AI for personal profiles requires a paid Gemini tier and active Pro membership.
- `Paymongo-Signature` webhook verification and an idempotent database function that activates prepaid membership only after a confirmed `checkout_session.payment.paid` event.

**These integrations are code-complete but not live until the owner supplies provider credentials, runs the Supabase SQL, configures PayMongo, and completes the test checklist.** No secrets are included in this ZIP. See `docs/SETUP-AUTH-BILLING.md` and `docs/SUPABASE-BILLING-SETUP.sql`.

### Payment method behaviour

- QR Ph is enabled by default after PayMongo activation and can be scanned with participating bank/e-wallet apps, including GCash, Maya, and GoTyme.
- Separate GCash/Maya wallet buttons, cards, and direct online banking require an approved registered business type and payment-method activation. PayMongo's current Philippines rules say Individual accounts can request QR Ph only, need a registered business type for live API keys and other methods, and have a 30-day registration window after activation.
- GoTyme and participating bank/e-wallet apps can scan QR Ph.
- Direct online banking methods appear only when enabled and supported by the merchant account.
- GCash and QR Ph plans are prepaid periods with manual renewal. Automatic recurring billing is not claimed for these methods.
- PayMongo's signed webhook, not a screenshot or return URL, is the source of truth for Pro activation.

## Live interview and microphone limits

| Feature | Status |
|---|---|
| Live Interview Copilot: Web Speech transcription, question detection, confidence, confirm-before-answering, auto mode, local practice answers, copy/regenerate/shorter/simpler | Implemented; automated tests use a simulated recogniser |
| Microphone Test Center: browser support, HTTPS, permission, transcript and spoken-question test | Implemented; real-device testing still required |
| Voice-processing consent and provider disclosure | Implemented |
| Answer verification against numbered lines of the reviewed resume | Implemented and unit-tested |
| Simulated interview demo with fictional beginner profile | Implemented |
| Resume/job setup, private local extraction, redaction, profile review, local role-fit checklist and local interview preparation | Implemented; generative AI requires paid Gemini configuration and active Pro access |
| Automatic speaker diarization (interviewer vs candidate) | Not implemented |
| Capturing Zoom's internal audio from another Android app on the same phone | Not possible from a normal mobile website. InterviewMate can only listen to audio picked up by the device microphone. |

For the best live interview experience, open the deployed site in Chrome on a separate laptop/desktop or a second device, grant microphone access, and test it before the client call. A phone browser cannot directly capture the internal audio stream of the Zoom app running on that same phone. Recognition speed and accuracy depend on browser, microphone, room noise, language, and network; no instant-response guarantee is made.

## Deploy from an Android phone

1. Open `app.netlify.com` in Chrome. If the dashboard is cramped, tap ⋮ → **Desktop site**.
2. For a source-code update, commit the project files to the GitHub repository connected to Netlify (or connect a repository first). Netlify will run the build in the cloud. A source ZIP is not a compiled website and should not be dropped as if it were a `dist` folder.
3. In Netlify, confirm the build command is `npm run build`, publish directory is `dist`, and functions directory is `netlify/functions` (provided by `netlify.toml`).
4. Add the Gemini key and abuse-prevention variables from `.env.example` only if you want generative AI. The local profile organiser and local practice coach work without Gemini.
5. Complete the Supabase and PayMongo setup in `docs/SETUP-AUTH-BILLING.md`. Run the SQL before enabling account registration or checkout.
6. Redeploy, open the actual public HTTPS site in Chrome (not only the Netlify dashboard preview), and run the responsive and microphone checks.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npx netlify dev
```

## Honest production checklist

Before collecting real payments, complete merchant verification, confirm enabled payment methods, test each checkout method, set final pricing and refund/cancellation rules, publish Terms of Service and a Privacy Notice, provide a support contact, and confirm that account deletion and refund/dispute workflows are operational. Do not switch to live PayMongo keys until the test checklist passes.


## Validation note

The source was parsed for TypeScript/TSX syntax errors, the core Academy/local-coach modules passed a standalone TypeScript check, and the Academy catalogue was programmatically validated: 34 paths, 88 lessons, 31 templates, unique IDs, valid quiz answers, and starter kits for every path. The full React/Vite build, Vitest suite, and actual browser/device rendering could not run in the current editing environment because dependencies could not be fetched. Responsive CSS and the supplied mobile screenshots were reviewed, but do not treat that as a completed device test. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in the connected Netlify build environment before replacing the live deployment.
