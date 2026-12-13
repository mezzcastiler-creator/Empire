# Next steps (handoff)

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

Read this first when you come back. It says what is done and what is next.

## Done: v3.11.1 live interview repair (branch `claude/bold-planck-36uecy`)
- One-tap live interview: finds questions (including paused and follow-up ones) and answers them by itself; honest mic health; screen kept on; answer-first layout.
- "Watch a live demonstration" (simulated, labelled) and "Practise with your own background".
- Phone home page JavaScript 310 KB to 105 KB.
- Live on Cloudflare (version `cb550f35`). Reports: `V3.11-FULL-REPAIR-REPORT.md`; owner to-do: `OWNER-ACTIONS.md`.
- Next: owner runs the 10-minute Android microphone test (`LIVE-INTERVIEW-TEST-REPORT.md`), then adds PayMongo test keys.

## Done: v3.11.0 production repair (branch `claude/bold-planck-36uecy`)
- Interview coach: practice (8 roles, 5 types, 3 levels), 12 lessons, progress; AI feedback that must quote the answer; quick check when AI is off.
- Accounts: clear error messages, password meter, duplicate-email detection; one database file `supabase/schema.sql`.
- Payments: endpoint tests for the webhook and the Pro check. Live test still needs PayMongo test keys.
- Home page fully bright (hero, live-call showcase, footer).
- Reports: `docs/PRODUCTION-QA-REPORT.md`, `docs/OWNER-SETUP-GUIDE.md`, `docs/ENVIRONMENT-VARIABLES.md`, `docs/KNOWN-ISSUES.md`.

## Next for v3.11.x, in order
1. Done 2026-12-10: the site moved to Cloudflare (https://app.interviewmate-ai.workers.dev) because Netlify's credits ran out. Supabase accounts work there and were tested live with a real account. Next: the owner's free Gemini key and PayMongo test keys as Cloudflare secrets (`docs/OWNER-SETUP-GUIDE.md` steps 3 and 4).
2. Owner: PayMongo test keys and webhook (step 3). Then Claude can run the live payment tests.
3. Real-phone mic test of the coach and the live helper.

## Done: v3.10.1 repair round (branch `claude/bold-planck-36uecy`)
- Live listening: no double recognisers, auto-reconnect, silent exit, restart-loop guard.
- Question detection fixes with a 39-case regression test; follow-ups wait for a tap.
- AI answers: 20–40 s spoken shape, safe retry (no retry after timeout), extra Gemini fallback (3.6 Flash).
- Sign-in survives network drops; double-tap guards on sign-in and checkout.
- Live workspace on phones: answer near the top during a session.
- Report: `docs/MISSION-REPORT-v3.10.1.md` (ledger, checks, blocked items, changed files).

## Done: v3.10.0 (branch `claude/bold-planck-36uecy`, saved on GitHub)
- English first; Tagalog help is one switch at the top (off by default).
- Natural interviewer voice (Maya / Jordan) and coach voice from open-source clips.
- Record your own voice for every answer line (stays on the device).
- Lessons finish with the quick quiz; the writing task is optional.
- "Start here" on the home page: five first steps plus a small word list.
- Polish: even simulator settings row on phones, bigger answer buttons, calm quiz feedback.
- Focused security check: `docs/SECURITY-CHECK-v3.10.md` (no confirmed problems).
- Notes: `docs/WHAT-CHANGED-AND-WHY-v3.10.md`.

## Next (from v3.10), in order
1. Real-device test: open the Live screen on Chrome for Android, allow the mic, and ask "Tell me about yourself", then "Tell me more"; also record a voice line on an iPhone and an Android phone. Tell Claude what happened.
2. PayMongo sandbox payment on the Cloudflare site (`/api/setup-check` first).
3. More premium design: an isometric "how the live coach works" figure (mic, question, simple English lines), richer hero motion. Phone first, reduced-motion safe. Must not claim voice recognition of who is speaking.
4. Make `docs/SKILLS-GUIDE.md` English first with a short Taglish summary at the top.

## How to continue in a new session
- Say: "Continue from docs/NEXT-STEPS.md."
- Regenerate voice clips only if lines change: see `scripts/voice/generate.py`.

## Not tested yet
- Microphone recording on real phones (tested only in headless Chromium).
- PayMongo sandbox payment and the live Supabase setup.
