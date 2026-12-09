# What changed in v3.10, and why

## 1. English first, Tagalog only when asked
- **What:** Tagalog help is off by default (`src/lib/lang.ts`). One switch in the top bar turns it on for the whole site. The separate toggles on the home page, VA explainer and roadmap were removed.
- **Why:** English is the language clients use. Tagalog should help, not appear first.
- **Phone:** at 480px and below the Plans button moves into the menu so the switch fits; at 374px and below the switch label shortens to "TL".

## 2. A natural interviewer voice
- **What:** 118 short MP3 clips (`public/voice/`, 2.8 MB) made with the open-source Kokoro-82M model (Apache-2.0). Maya and Jordan voices for the 12 fixed interview questions; a coach voice for 94 answer and rescue lines. Clips are matched by a hash of the spoken text (`src/live/voiceKey.ts`). If a clip is missing, the best browser voice is used.
- **Why:** the browser voice sounded robotic.
- **Regenerate:** `scripts/voice/generate.py` (instructions at the top). Lines with blanks like `[your tool]` are not pre-recorded; users are asked to record those themselves.
- **Fixed:** a question could read "the this role position" when no job title was given.

## 3. Record your own voice
- **What:** each answer line in the Question helper and Rescue tray has Record / Play / Redo / Delete (`src/components/LineVoice.tsx`, `src/live/myVoice.ts`). Up to 25 seconds per line, stored in the browser (IndexedDB). Playing a line uses your recording first.
- **Why:** hearing your own voice saying the answer builds confidence.
- **Privacy:** never uploaded, no cloning, delete any time.

## 4. Question helper is English first
- **What:** "What they're asking" in plain English for all 37 question types, plus an English tip. Tagalog meaning and key words show only when Tagalog help is on.

## 5. Lessons finish with a quiz
- **What:** the "Your exercise / Show what you learned" box is now inside "Optional, for later". Finishing a lesson needs only a correct quick-check answer, with instant right/wrong feedback.
- **Why:** beginners were asked to write about something they had not learned yet.

## 6. Start here for total beginners
- **What:** a section under the hero with five steps (learn what a VA does, pick a niche, check the mic, practise, make a first-client plan). Each step opens the real tool and gets a check when opened (saved on the device). A small word list explains VA, client, niche and portfolio.

## 7. Polish
- Simulator settings (voice picker, slow voice, voice on/off) are one even row on phones, with clear On/Off labels.
- Answer-line buttons are 40px tall for easier tapping.
- Quiz feedback fades in gently; correct answers get a small pop. All motion respects reduced-motion settings.

## 8. Security check
See `docs/SECURITY-CHECK-v3.10.md`. No confirmed problems in payments, Pro access or premium content. Sandbox payment and live database checks still need to be done on the deployed site.

## Tested
- Typecheck, 230 unit tests (7 new voice tests), production build.
- Headless Chromium at 390px: voice clips load, no page overflow, no console errors; Start here and the simulator settings checked by screenshot.
- Whisper transcription check of all 118 clips (114 matched closely; 4 had small spelling differences only).

## Not tested
- Microphone recording on a real iPhone (Safari) or Android phone.
- PayMongo sandbox payment on the deployed site.
