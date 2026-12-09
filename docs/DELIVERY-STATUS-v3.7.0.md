# InterviewMate AI v3.7.0 — Delivery status

Prepared: 9 December 2026

## Included code changes

- Replaced the full public Academy data bundle with a limited free-preview dataset: 34 path outlines, 36 lesson previews, and 3 free templates.
- Moved the complete 34-path / 88-lesson / 31-template Academy catalogue into the Netlify server function bundle.
- Added `/api/academy-content`, which returns the full catalogue only after the server verifies the signed-in user and active prepaid Pro membership.
- Added Free Preview / Pro gating across the Academy and protected personalised interview routes.
- Removed the required manual `Interviewer / I'm answering` selector. The live copilot now continuously evaluates transcript wording and auto-answers only high-confidence question detections; uncertain detections remain reviewable.
- Added a separate microphone hardware input-level test using `getUserMedia` and Web Audio, distinct from speech-to-text recognition.
- Improved speech recognition language default and restart tracking; improved messages for no speech and service errors.
- Added scroll-to-top behaviour when changing application views and Academy tabs/lessons; selecting a classroom lesson scrolls the player into view.
- Improved mobile listening status and narrow-screen readiness card layout.
- Hid registration/sign-in password fields when Supabase is not configured, and added clearer setup diagnostics for Supabase, PayMongo, and optional Gemini.
- Removed paid Gemini as a prerequisite for checkout. The local Pro interview coach works without a Gemini API; paid Gemini is an optional enhancement for generative answers on private profiles.
- Clarified that QR Ph is prepaid/manual renewal and that separate wallet/card/bank payment options depend on PayMongo merchant eligibility and activation.

## Checks performed for this handoff

- TypeScript/TSX/MTS syntax transpilation: 80 source files checked; 0 syntax diagnostics.
- Server-side Academy catalogue transpilation/load check: 34 tracks, 88 lessons, and 31 templates confirmed.
- Public free-preview data check: 34 path outlines, 36 preview lessons, and 3 free templates confirmed.
- ZIP packaging: source archive excludes `node_modules`, `.env`, `.netlify`, and `dist`; ZIP integrity checked.

## Checks not completed

- `npm ci` did not complete in the current environment (dependency installation timed out).
- Full `npm run typecheck`, `npm test`, and `npm run build` have therefore not passed and must be run in Netlify or another complete Node 22 build environment.
- No live Netlify deployment was performed.
- Supabase and PayMongo are not connected by this source package. Registration, login, and payments still require the owner to configure the project credentials, run the SQL, configure the webhook, and complete provider verification/testing.
- No physical Android microphone test or live checkout test was performed.

## Deployment caution

This is the updated **source-code ZIP**, not a compiled `dist` folder and not a live deployment. Deploy through the existing Git-connected Netlify build (`npm run build`, publish directory `dist`, functions directory `netlify/functions`). Use a deploy preview first. Do not replace the current production deployment until the complete build, account, payment, microphone, and responsive tests pass.
