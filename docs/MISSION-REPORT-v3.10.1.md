# InterviewMate AI v3.10.1: repair mission report

Date: 2026-12-10 · Branch: `claude/bold-planck-36uecy` · Starting point: `backup/v3.10.0-before-mission` (2195e1d)

Status words used here: **PASS** (tested and works), **FAIL** (tested and broken), **BLOCKED** (cannot be tested until something outside the code is done), **NOT TESTED** (not checked in this round).

## 1. What was fixed (issue ledger)

| ID | Area | Severity | What was wrong | Fix | Status |
|----|------|----------|----------------|-----|--------|
| L1 | Live listening | High | A restart timer was not cancelled on Stop, so a quick Stop → Start could run two recognisers: duplicate text, and a leak. | Session token plus one pending restart that Stop cancels. Late events from an old recogniser are ignored. A second Start while listening does nothing. | PASS (unit + browser) |
| L2 | Live listening | High | Leaving the Live screen called `stop()`, which flushed the last words and could start an AI request after exit. | New silent `dispose()` on unmount (Live, Demo, Mic test). A question cut off by Stop now waits for a tap. | PASS (unit) |
| L3 | Live listening | Medium | The restart-loop guard switched itself off after the first speech, so a broken mic could restart forever. | Counts failed starts in a row (ended in under 3 s with no speech), backs off 250 ms → 2 s, gives up after 6. Normal silences keep listening. | PASS (unit) |
| L4 | Live listening | Medium | One network blip stopped listening with an error. | Reconnects by itself up to 3 times (1 s, 2 s, 4 s), with a new "Reconnecting…" state. The budget resets when speech is heard. | PASS (unit + browser) |
| D1 | Question detection | High | 15 of 32 real interview lines were missed or misjudged. Examples: "Why should we hire you" was rejected; "Um so uh what made you apply…" was rejected; "What I like about this role is…" asked for a tap. | Fillers stripped in a loop; "we" no longer marks a self-question; question word + "you" bonus; indirect prompts ("I'd like to know more about your…"); word stems (strengths, clients, shifts); candidate statements ("what I…") rejected; screen-share and "can you repeat" talk rejected. | PASS (39-case regression test) |
| D2 | Question detection | Medium | Short follow-ups ("Tell me more", "Can you elaborate") were dropped. | Labelled `follow-up`. They always wait for a tap, with a "Follow-up to the last question" badge and one short reason. | PASS (unit + browser) |
| D3 | Question detection | Medium | A re-heard question with a filler ("Um, tell me about yourself?") was emitted again. Overlapping re-sent words were kept. | Near-duplicate suppression for 20 s. Overlap of 3 or more words between results is stripped. | PASS (unit + browser) |
| A1 | AI answers | Medium | After a 15 s timeout the app retried once: up to 30 s of waiting, and a possible second AI charge. | A timeout shows a local draft at once with a note. Only a fast connection failure (under 4 s, so it never reached the AI) is retried, once. Offline goes straight to a local draft. | PASS (unit) |
| A2 | AI answers | Medium | Requests kept running after leaving the screen. | All in-flight requests are cancelled on unmount; a cancelled request changes nothing. | PASS (unit) |
| A3 | AI answer quality | Medium | Answers were 30–60 words (about 15 s), with no shape and no rules for salary, weakness, "any questions" or follow-ups. | 50–90 words (about 20–40 s spoken): direct first sentence, one sourced example, a link to the job. Salary/rate never gets an invented figure. Shorter = 20–35 words, simpler = 40–70 plain words. The existing source-citation and fact-check rules are unchanged. | PASS (prompt tests). Live Gemini output: BLOCKED (see 4) |
| A4 | Gemini | Low | `maxOutputTokens` 700 could cut off a longer JSON reply, which then fails. | 1200. | PASS (unit) |
| A5 | Gemini models | Low | Model names needed checking against Google's current list. | Checked on 2026-12-10: `gemini-3.8-flash`, `gemini-3.6-flash` (GA), `gemini-3.5-flash-lite`, `gemini-flash-latest` are current. Added 3.6 Flash as the second fallback. `thinkingLevel` LOW is valid and is never combined with `thinkingBudget`. | PASS (docs check + unit) |
| S1 | Sign-in | Medium | Any failed session refresh, even a dropped connection, signed the person out. | Sign-out only when the account service rejects the session (4xx). Offline or 5xx keeps the session, and the refresh retries every 30 s. | PASS (unit) |
| S2 | Sign-in | Low | Account requests could hang with no time limit; 429 showed a raw message. | 20 s limit with a plain message; 429 says "wait a minute". | PASS (unit) |
| S3 | Sign-in / checkout | Low | A fast double tap could send two sign-in or checkout requests before the button disabled. | In-flight guard on both. (Checkout already reused one `requestId`, so no double charge was possible.) | PASS (code review) |
| U1 | Live workspace | Medium | On a phone, three setup cards pushed the question and answer far down during a live session. Reconnecting showed a contradictory "Not listening". | Setup help shows before the first Start only; during a session the answer sits under the status bar. Call-audio linking moves below the transcript. Reconnect shows "Resumes by itself". | PASS (browser, before/after) |
| U2 | Accessibility | Low | The logo button's spoken name didn't match its visible text (axe). Two small text buttons were under 24 px tall. | The name now comes from the visible text; buttons are 32 px tall. | PASS (axe: 0 serious or critical on 5 screens × 3 widths) |

Kept as is, on purpose:
- `lastFinal` resets when a recogniser restarts. A new session never re-sends old text, and keeping it would drop a real repeated question.
- The phone scroll-rail thumb is drawn at 22 px but has a 44 px tap area (`::before`). It is the only remaining "small target" in the check.

## 2. Checks run

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | PASS |
| `npx vitest run`: 20 files, 292 tests (was 230) | PASS |
| `npx vite build` | PASS |
| New tests fail on the old code (checked for the speech tests: 7 of 7 fail on v3.10.0) | PASS |
| Browser test, fake recogniser, 390 px and 1440 px: listening; one answer per question; repeat ignored; follow-up waits; network drop → reconnect → listening; pause leaves no recogniser; no sideways scroll; no page errors | PASS (18/18) |
| Home, Demo, Live, Academy, Plans at 390 / 768 / 1440: overflow, page errors, axe serious or critical | PASS (0 / 0 / 0) |
| Home page speed (local preview, no throttling, so it is a best case): LCP 1100 ms at 390, 448 ms at 768, 616 ms at 1440; CLS ≤ 0.002 | Measured |
| Largest files (gzip): main 180 kB, 3D pearl scene 136 kB (loaded separately), PDF reader 134 kB (only when a resume is uploaded), CSS 59 kB | Measured, not changed this round |

### On the deployed test site (https://interviewmate-v310.netlify.app, deploy 6b19fc8b7239844b6a6d16a4)

| Check | Result |
|-------|--------|
| `/`, `/api/status`, `/api/billing-plans`, `/voice/manifest.json` answer 200; status lists the new model order | PASS |
| One real Gemini call with the fictional demo profile: 200 in 5.2 s on `gemini-3.8-flash`, 70-word answer (about 30 s spoken) with a direct start, one sourced example and a link to the job; the fact-check flagged 1 item for review | PASS |
| Custom profile on free-tier Gemini is refused (403), so no real resume reaches the free tier | PASS |
| Unsigned PayMongo webhook is refused (503, not configured) | PASS |
| Browser test with a fake recogniser on the live site, phone and desktop: all Live Copilot checks | PASS (16/16) |
| Console errors on the live site | One error, and it is not from this app: Netlify adds its own toolbar script (`/.netlify/scripts/hud`), which tries to run inline code and is blocked by the site's strict Content Security Policy. With that script blocked, the console is clean. The policy was kept strict on purpose. The owner can hide Netlify's toolbar in the Netlify site settings if they want a clean console. |

## 3. Security and privacy

No security behaviour was loosened.
- Free-tier Gemini still receives only the built-in fictional demo profile and its scripted questions; custom profiles need paid AI **and** an active Pro membership.
- No new logging. The copilot still logs only an error category, never a question, profile or answer.
- Pro access still comes only from a verified PayMongo webhook. A browser "payment success" page grants nothing; the account screen polls the server.
- Retrying was made stricter (no retry after a timeout), which lowers the chance of duplicate AI charges.

## 4. Blocked: needs the site owner

| Item | Why | What to do |
|------|-----|-----------|
| Real sign-up and sign-in | Supabase keys are not set on the test site | Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in Netlify, then follow docs/NETLIFY-TEST-GUIDE.md |
| Sandbox payment | PayMongo keys are not set | Add the **test** `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` |
| Live Gemini answers for real profiles | The site is on free-tier Gemini (demo profile only, by design) | Set up paid Gemini and `GEMINI_TIER=paid` only when you accept the cost and privacy terms |
| Real microphone on a phone | Needs a person and a device | Open the Live screen on Chrome for Android, allow the mic, and try the flow in section 2 |

Mobile limit (unchanged and stated in the app): a website on a phone cannot hear another app's audio, such as Zoom. Use a laptop with the call in a browser tab, or a second device on speaker.

## 5. Changed files

Source: `src/live/speech.ts`, `src/live/questionDetect.ts`, `src/live/useSuggestions.ts`, `src/components/LiveCopilot.tsx`, `src/components/DemoInterview.tsx`, `src/components/MicTest.tsx`, `src/components/SuggestionCard.tsx`, `src/lib/auth.ts`, `src/components/AccountCenter.tsx`, `src/App.tsx`, `netlify/lib/copilot.ts`, `netlify/lib/gemini.ts`, `shared/schemas.ts`, `shared/types.ts`, `src/premium.css`, `src/components/landing/landing-v39.css`.

Tests: `tests/speech.test.ts` (7 new), `tests/question-detect.test.ts` (new, 39 cases), `tests/answer-request.test.ts` (new, 8), `tests/auth-session.test.ts` (new, 5), `tests/copilot-endpoint.test.ts` (3 new), `tests/redesign.test.ts` (updated for the new "shorter" length).

Images: `docs/previews/before-after-question-v3.10.1.jpg`, `docs/previews/before-after-network-v3.10.1.jpg`.

## 6. Method and skills

Work was test-first: each fix started with a failing test, then the change, then the full suite. The browser checks use Playwright with a fake speech recogniser, so no real microphone is needed. Accessibility uses axe-core.

Skills formally invoked: **security-audit** (focused review, recorded in docs/SECURITY-CHECK-v3.10.md). The other listed skills were not invoked as tools in this round. Their practices (test-first, verification loop, accessibility audit, error handling, prompt rules) were applied directly and are listed here so nothing is overstated.
