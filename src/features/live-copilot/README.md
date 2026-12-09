# Live Interview Copilot: architecture (v3)

The live copilot is implemented. Engine: `src/live/`. UI: `src/components/LiveCopilot.tsx`, `MicTest.tsx`, `VoiceConsent.tsx`.
Server: `netlify/functions/copilot-suggest.mts` → `netlify/lib/copilot.ts`. Verification: `shared/copilot.ts`.

```
Device mic ─▶ Web Speech API ─▶ interim/final text ─┬─ "I'm answering"? → shown, never detected
                                                    └─ QuestionDetector → scoreQuestion (likely / uncertain)
                                                         ├─ confirm mode (default): pending card → user taps Answer
                                                         └─ auto mode (experimental): likely → answer; uncertain → pending
                                                              ─▶ dedupe (45 s) ─▶ POST /api/copilot-suggest (15 s timeout, 1 retry)
                                                                   ─▶ Gemini (low thinking, numbered sources)
                                                                   ─▶ claim verification → support computed server-side
```

This folder (`types.ts`) holds contracts for future audio sources. What those are, and why same-phone Zoom capture isn't possible from a website, is covered in `docs/PLATFORM-SUPPORT.md` and `docs/SPEAKER-DIARIZATION.md`.
