# QA report: v3.8.0 Elite Career Studio

Date: 9 December 2026. Everything below was run in a Linux cloud container: Node 22.23.5, npm 10.9.9, Playwright 1.63 with Chrome for Testing 158 (headless), axe-core 4.14.1.

**Rule used in this report:** a check is marked as passed only if it was actually run. Anything that needs real credentials, a real phone or a live provider is listed under "Not tested". It is not counted as passed.

## 1. Clean install, typecheck, build and tests

Run on a clean copy of the source (only the files that go into the ZIP: no `node_modules`, `dist`, `.env` or `.git`).

| Step | Command | Result |
|---|---|---|
| Install | `npm ci` | Passed: 178 packages, **0 vulnerabilities** |
| Typecheck | `tsc --noEmit -p tsconfig.json` | Passed: 0 errors |
| Build | `vite build` | Passed: 333 modules, built in 0.6 s. One size warning (see section 7) |
| Tests | `vitest run` | Passed: **14 files, 183 tests, 0 failed, 0 skipped** |

`npm run verify` runs typecheck → build → tests, so the scan of the built site (section 4) always runs on the fresh `dist/`.

| Test file | Tests | What it covers |
|---|---|---|
| `billing-sql.test.ts` (new) | 11 | Runs both Supabase SQL files on a real Postgres (PGlite) with Supabase-like roles: sign-up trigger, one activation per paid checkout, duplicate events ignored, early renewal extends from the current end date, tampered plan period rejected, failed attempts grant nothing, partial vs full refunds, RLS shows members only their own rows and blocks browser writes, account deletion keeps an unlinked payment record |
| `paymongo-webhook.test.ts` (new) | 13 | Signature (valid, tampered, older than 5 minutes, malformed header), live/test key mismatch, wrong amount, currency, plan or user, owner price override, `payment.failed` never activates, final vs pending refunds, unused events, payment-method allow-list (default QR Ph), old unpaid checkouts shown as not completed |
| `public-bundle.test.ts` (new) | 5 | Locked Pro text is absent from browser source and from `dist/`; browser code never imports server files; no secret key values in `dist/` |
| `career-tools.test.ts` (new) | 18 | 15 unique tools, 30-day roadmap, 14-day sprint, Niche Finder scoring, skill gaps, scam-flag checks, templates, follow-up dates, CSV formula protection, practice projects labelled fictional |
| `auth-redirect.test.ts` (new) | 5 | Email confirmation, password recovery, expired links, other errors, ordinary page links |
| `academy.test.ts` | 9 | Library counts pinned to the server library, free preview vs locked split |
| `copilot-endpoint.test.ts` | 19 | AI endpoint: request validation, demo-profile marker, model fallback, quota, timeout and safety errors, rate limits, never logs question or profile content, stores only a salted hash instead of the IP |
| `live.test.ts` | 30 | Question detection, likely / uncertain / reject scoring, auto-answer rules |
| `speech.test.ts` | 11 | Speech recognition wrapper and restarts |
| `core.test.ts`, `verify.test.ts`, `redesign.test.ts`, `beginner-local-mode.test.ts`, `demo-profile.test.ts` | 62 | Existing app logic, carried over unchanged |

## 2. Responsive check (8 widths)

Script: Playwright opens a production build (`vite preview`) with reduced motion, at each width, on four screens: home, career tools, plans and Academy. Phone widths use touch emulation. It records page errors, horizontal overflow (page `scrollWidth` vs viewport) and any element that sticks out past the right edge.

| Width | Home | Career tools | Plans | Academy |
|---|---|---|---|---|
| 320 | OK | OK | OK | OK* |
| 360 | OK | OK | OK | OK* |
| 390 | OK | OK | OK | OK* |
| 430 | OK | OK | OK | OK* |
| 768 | OK | OK | OK | OK |
| 1024 | OK | OK | OK | OK |
| 1280 | OK | OK | OK | OK |
| 1440 | OK | OK | OK | OK |

OK = no page errors and page width equal to the viewport (no sideways scrolling).
\* The Academy tab bar (Courses / Practice Lab / Interview Gym / Membership) is wider than a phone screen and scrolls sideways on its own. Its last tabs are reported as past the edge, but the page itself does not scroll sideways.

## 3. Accessibility (axe-core, WCAG 2.0/2.1 A and AA)

| Where | Widths | Serious or critical issues |
|---|---|---|
| Home, career tools, plans, Academy | 320, 390, 768, 1440 | **0** |
| A lesson page (Academy → course → lesson) | 390, 1440 | **0** |
| Account dialog with the owner setup checklist | 390 | **0** |

Found and fixed during this QA:
- Academy: 137–142 colour-contrast failures from the old warm greys (`#8b806e`, `#8a8172`, `#777064` on `#eee9df`): tabs, course meta, progress, side cards, chips. They now use the new palette's ink colours.
- Lesson page: `#b49a67`, `#8b7448` and `#77819e` text: fixed.
- Account setup checklist: `#77819a` and `#707a96` small text: fixed.
- Academy hero: the "Find my path" proof line was light text on the new light hero: fixed.
- Plans table: the "◐" sample symbol showed as a tiny dot. It is now a "Sample" label, and screen readers read the cell's text.

Not checked by axe: the Live Interview Studio while listening (needs a microphone), and the PayMongo checkout page (PayMongo's own site).

## 4. Pro content and secrets in the public bundle

`tests/public-bundle.test.ts` collects more than 150 text snippets that only Pro members should see:
- locked lesson bodies and exercises;
- locked templates;
- the 4 locked Practice Lab scenarios;
- the 19 locked Interview Gym questions;
- the 6 locked mock client projects;
- Graphic Design guide parts 4–15.

It checks that none of them appear in any file under `src/` or in the built `dist/`. Result: **none found**.

Two templates are free on purpose: `tool-social-calendar` and `research-source-log`. Their text is already part of two free sample lessons, which include them as worked examples: "Build a content calendar that has a purpose" (Social Media Manager) and "Research information with traceable sources" (Data Entry & Web Research VA). The test leaves out any template whose opening text appears in a free lesson. Anything else that leaks fails the test.

Secrets scan of `dist/`:
- no PayMongo secret or webhook keys (`sk_live_`, `sk_test_`, `whsk_…`);
- no Supabase secret keys (`sb_secret_`);
- no JWT whose role is `service_role`.

Result: **none found**. Only the Supabase URL and anon key are meant for the browser (`VITE_` variables).

## 5. Browser walkthroughs (headless Chromium, production build)

| Flow | Result |
|---|---|
| Home page: hero, roadmap cards, career tools, plans section, footer links | Works. Buttons open the right screens |
| Career tools hub → Niche Finder, Learning Planner, Job Safety Center | Work. The safety check flags a sample "registration fee + Telegram + valid ID" post |
| Application Tracker: add an entry, reload the page | The entry is still there after the reload (saved on the device) |
| Plans page: comparison table, FAQ, "Start learning free" | Works |
| Account dialog with no Supabase keys | Shows the owner setup checklist and "Status unavailable on this deployment (static preview)". **No sign-up form appears** |
| Live Interview Studio, demo mode with the fictional sample profile, questions typed into "Type a question" | Two answer cards, "Earlier answers (1)", regenerate buttons, copy. No page errors |
| Academy → "Start from lesson 1" → Save lesson, reload, open Bookmarks & Notes | The button changes to "Saved to Bookmarks" and the lesson is listed under Bookmarks & Notes after the reload |

## 6. Not tested

These need credentials, devices or services this container does not have. They must be tested on the deploy preview before production (`docs/OWNER-SETUP.md`, section 4).

- **Supabase on a real project:**
  - sign-up email delivery, the confirmation link, password reset email;
  - the real redirect back to the site;
  - account deletion;
  - RLS on the live database.

  The SQL and RLS rules were tested on PGlite, not on Supabase itself.
- **PayMongo sandbox:**
  - a real test checkout with QR Ph, GCash or Maya;
  - real webhook delivery and signature from PayMongo;
  - real refunds.

  No PayMongo keys were available. The webhook logic was tested with locally signed sample events.
- **Netlify Functions runtime:** no Netlify deploy was made. All `/api/*` endpoints were tested as code, not on Netlify.
- **Real phones:** Android Chrome and iOS Safari, touch scrolling feel, the 3D pearl on real GPUs.
- **Microphone and speech recognition:** "Start listening" does not start in headless Chromium (no speech service). Continuous listening, question detection from live audio and the microphone test were not tested with a real microphone.
- **Gemini:** no API key; real AI answers were not tested. The model name in `.env.example` (`GEMINI_MODEL=gemini-3.8-flash`) was carried over from v3.7.1 and has not been checked against Google's current model list.
- **Git push:** a push to GitHub from this container was refused (403: the Claude GitHub App is not installed on the repository). The work is committed locally and delivered as a ZIP.

## 7. Known gaps

- Only **Graphic Design VA** is written in the full 15-part format. The other 33 paths keep their existing depth (`docs/ACADEMY-AUDIT-v3.8.md`).
- The 3D pearl chunk is **547 kB** (minified). It loads only on the home page, after the page has painted, and only when motion effects are on, WebGL works and Data Saver is off. Everyone else sees the CSS pearl. The PDF reader's worker file is 1.27 MB but is loaded only when a PDF résumé is opened.
- PayMongo does not send an event when a checkout simply expires. Pending attempts older than 24 hours are shown as "not completed" instead.
- QR Ph, GCash and Maya are one-time payments, so renewal is manual. There is no auto-renew.
