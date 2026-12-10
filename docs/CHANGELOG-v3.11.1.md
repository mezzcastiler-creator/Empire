# Changelog v3.11.1 (10 December 2026)

Live interview repair, a hands-free demo, and a faster site on phones. Deployed to https://app.interviewmate-ai.workers.dev (Cloudflare version `cb550f35`).

## Live interview
- One tap: Start listening, then questions are found and answered by themselves.
- Questions with a pause in the middle are no longer lost.
- Follow-ups ("Tell me more", "Can you give me an example?") are answered automatically and linked to the earlier question.
- The candidate's own words, their own questions to the interviewer, and the suggested answer read aloud are not treated as questions.
- Honest mic health: "waiting to hear speech" until speech is recognised, with Restart and Test microphone actions after 8 and 20 seconds of silence.
- The screen stays on while listening. If you switch app, listening pauses, and it resumes by itself only within 2 minutes (shown in the voice notice).
- New answer-first layout: status, question, then a large answer with Copy, Read aloud (tap only), Shorter, Simpler English and Regenerate. The Tagalog meaning and resume evidence come after.
- Every answer appears at once from the profile, labelled "Quick answer · made on this device, not AI". With paid AI switched on, the AI improves it in the background, and the label changes only when the AI answer arrives.
- No page jumps while you scroll. The transcript follows only when you're at its bottom.
- A "Test microphone" button is always on the live screen.

## Demo
- New **Watch a live demonstration**: a simulated call with recorded interviewer voices, a word-by-word transcript, automatic answers from the real engine, Tagalog meaning, evidence, a follow-up and a paused question. Labelled "Simulated" throughout.
- **Practise with your own background**: answer as the sample candidate, or add your resume (read on your device) and choose your niche and position.

## Answers
- More natural on-device answers: "I'm a beginner virtual assistant, focusing on e-commerce support."
- Fixed wrong matches: "approach" no longer matched tools, "template" no longer matched deadlines, and "accurate" no longer matched salary.
- "Can you tell me a little about yourself" now gets the introduction answer.
- The AI prompt now keeps practice projects described as practice, never as paid work.

## Speed
- Home page JavaScript on a phone: 310 KB → 105 KB.
- Screens load on first use. Phones keep the CSS pearl (no three.js) and native scrolling (no Lenis).
- Scroll effects no longer force a re-layout for each element.

## Fixes found in QA
- Tablet header (768–1024 px): the links overlapped. Tablets now use the compact menu.
- An open menu sits above the scroll rail.
- The status bar on the live screen is fully opaque.

## Tests
- 423 tests in 28 files, all passing. New: `live-engine` (30), `live-health`, `live-answers` (15). `speech` was updated for the resume-within-2-minutes behaviour.
- Browser checks at 320, 360, 390, 430, 768, 1024, 1280 and 1440 px on the build and the live site: 0 problems, and 0 axe WCAG A/AA violations on the live and demo screens.

## Still blocked or not tested
- Real Android microphone: **NOT TESTED** (owner, 10 minutes; see `LIVE-INTERVIEW-TEST-REPORT.md`).
- PayMongo test checkout: **BLOCKED** (owner's test keys).
- AI-enhanced answers: **BLOCKED** (no Gemini key or paid tier on Cloudflare).

See `V3.11-FULL-REPAIR-REPORT.md`, `PERFORMANCE-REPORT.md`, `PRODUCTION-AUTH-PAYMENT-STATUS.md` and `OWNER-ACTIONS.md`.
