# Next steps (handoff)

Read this first when you come back. It says what is done and what is next.

## Done in v3.10 part 1 (commit 0ea481a)
- English is the main language. Tagalog help is off by default; turn it on with the "Tagalog help" switch at the top.
- Interview simulator voice: natural pre-made clips (open-source Kokoro model) for the fixed questions and coach answers. Pick Maya (woman) or Jordan (man).
- "Record your voice": every answer line has Record / Play / Redo / Delete. The recording stays on your device (IndexedDB), is never uploaded, and plays when you tap the line.
- Academy lessons: finish a lesson with the quick quiz only. The writing task is now "Optional, for later".

## Next, in order
1. Start-here tutorial for total beginners (plain words, 5 short steps).
2. Security check: payments webhook, Pro check on the server, premium lessons not in public files.
3. More premium design and gentle animation (phone first, reduced-motion safe).
4. Final QA (typecheck, tests, build, phone screenshots), version 3.10.0, notes.

## How to continue in a new session
- Branch: `claude/bold-planck-36uecy`.
- Say: "Continue from docs/NEXT-STEPS.md."
- Regenerate voice clips only if lines change: see `scripts/voice/generate.py` (header explains).

## Not tested yet
- Real phone mic recording on iPhone Safari and Android Chrome (tested only in headless Chromium).
- Push to GitHub is blocked (Claude GitHub App not installed on the repo).
