# Next steps (handoff)

Read this first when you come back. It says what is done and what is next.

## Done: v3.10.0 (branch `claude/bold-planck-36uecy`, saved on GitHub)
- English first; Tagalog help is one switch at the top (off by default).
- Natural interviewer voice (Maya / Jordan) and coach voice from open-source clips.
- Record your own voice for every answer line (stays on the device).
- Lessons finish with the quick quiz; the writing task is optional.
- "Start here" on the home page: five first steps plus a small word list.
- Polish: even simulator settings row on phones, bigger answer buttons, calm quiz feedback.
- Focused security check: `docs/SECURITY-CHECK-v3.10.md` (no confirmed problems).
- Notes: `docs/WHAT-CHANGED-AND-WHY-v3.10.md`.

## Next, in order
1. Real-device test: record a line on an iPhone and an Android phone; tell Claude what happened.
2. PayMongo sandbox payment on the deployed Netlify site (`/?setup-check` first).
3. More premium design: an isometric "how the live coach works" figure (mic, question, simple English lines), richer hero motion. Phone first, reduced-motion safe. Must not claim voice recognition of who is speaking.
4. Make `docs/SKILLS-GUIDE.md` English first with a short Taglish summary at the top.

## How to continue in a new session
- Say: "Continue from docs/NEXT-STEPS.md."
- Regenerate voice clips only if lines change: see `scripts/voice/generate.py`.

## Not tested yet
- Microphone recording on real phones (tested only in headless Chromium).
- PayMongo sandbox payment and the live Supabase setup.
