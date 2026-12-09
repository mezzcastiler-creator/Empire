# InterviewMate AI v3.7.0 — Change log

## Access, membership, and paid learning
- Split the full original Academy catalogue into a server-only Netlify function bundle and a limited public preview.
- Free preview: 3 Start Here lessons, one sample lesson per other niche, 3 templates, 1 Practice Lab scenario, 3 Interview Gym questions, and sample Original Classroom walkthroughs.
- Pro: all 34 paths, 88 lessons, 31 templates, complete Practice Lab and Interview Gym, Client Launchpad, full classroom, cloud progress, and private-profile AI tools.
- Added `/api/academy-content`, which verifies an active Pro subscription on the server before returning full lesson bodies and templates.
- Added membership-aware content loading and locked lesson/template states with upgrade actions.
- Updated tests to validate both the full server catalogue and the restricted public preview.

## Account and payment diagnostics
- Registration and login fields no longer invite password entry while Supabase is not configured.
- `billing-plans` now returns non-secret setup readiness for Supabase, PayMongo, and paid Gemini.
- Plan cards explain why checkout is paused and what is required before a real charge can be accepted.
- Pro checkout now requires only Supabase and PayMongo. The local profile-based live interview coach works without an AI API; paid Gemini is an optional enhancement for private-profile generative answers.
- Updated Pro feature descriptions and Philippine QR Ph payment wording.

## Interview and microphone
- Removed the manual "Interviewer / I'm answering" speaker switch.
- Live Copilot now continuously classifies question-like phrases and auto-answers high-confidence detections by default; uncertain phrases still require review.
- Updated the UI to explain that browser speech recognition does not identify speaker identity.
- Added an independent microphone input meter using `getUserMedia` and Web Audio.
- Fixed speech-restart tracking so a recognizer restart does not erase the fact that speech was already received.
- Default speech language is now English (Philippines).

## Navigation and mobile
- Academy view, tab, track, and lesson changes scroll to the top.
- Selecting a classroom lesson scrolls the player into view.
- Reduced the mobile sticky listening bar height and improved small-screen spacing.
- Fixed mobile readiness cards where a status badge forced explanatory text into a very narrow column.

## Not claimed as complete
- Supabase, PayMongo, and Gemini credentials are not included and must be configured by the site owner.
- PayMongo merchant approval and payment method activation remain account-level tasks.
- Full React/Vite build and Vitest suite were not run because dependency installation timed out in this environment.
- Real Android microphone and live checkout tests still require deployment and provider accounts.
