# Live interview test report (v3.11.1)

Statuses: **PASS**, **FAIL**, **BLOCKED**, **NOT TESTED** only.

## How it was tested

1. **Unit tests** (`tests/live-engine.test.ts`, `tests/live-health.test.ts`, `tests/live-answers.test.ts`, `tests/speech.test.ts`).
   - The detector runs on a fake clock.
   - Each phrase goes in exactly as Chrome on Android sends it: lower case, no punctuation.
2. **Browser checks with scripted speech** (Playwright, Chromium).
   - A stand-in for the browser's speech recognition feeds words into the real page, on the production build and on the live site.
   - This proves everything after the microphone: detection, timing, answers and layout.
   - It does **not** prove that a phone's microphone or Google's speech service hears a real voice.

## Results

### Detection and automatic answers

| Case | What was said (as recognised) | Status | Evidence |
|---|---|---|---|
| Tell me about yourself | `tell me about yourself`, `can you tell me a little about yourself`, `so tell me about yourself` | PASS | Answered automatically; introduction answer |
| Strengths | `what are your strengths`, `so what are your strengths` | PASS | |
| Why hire | `why should we hire you`, `okay so why should we hire you` | PASS | |
| Difficult client | `how would you handle a difficult client` | PASS | |
| Missed deadline | `what would you do if you missed a deadline` | PASS | Answer contains "as soon as I know" |
| Previous experience | `tell me about your previous experience` | PASS | Practice-only profile says so honestly |
| Can you give me an example | after a question | PASS | Marked follow-up, linked to the earlier question |
| Tell me more | after a question | PASS | Follow-up; on its own, with no earlier question, it waits for a tap |
| Follow-up after 3 minutes | `tell me more` 3+ minutes later | PASS | Not linked to the old question |
| "And why…" right after a question | within 10 s | PASS | Joined into one question |
| No punctuation | all of the above | PASS | |
| Pause mid-question | `what would you do if` … `you missed a deadline` | PASS | Held, then answered as one question; browser check and live site |
| Long pause mid-question | first half only | PASS | Given up after the hold; not answered half-way |
| Candidate statement | `i handled the calendar for three doctors…` | PASS | No answer made (browser check, live site) |
| Candidate asking | `can i ask about the schedule`, `should i share my screen` | PASS | Not answered automatically |
| "Why should you hire me? Because…" | | PASS | Not answered automatically |
| Candidate reading the answer aloud | | PASS | Ignored (echo check) |
| Same question twice | | PASS | One answer |

### Timing (browser, scripted speech)

| Width | Last word → answer on screen | Answer top (px from top of screen) | Status |
|---|---|---|---|
| 320 × 640 | 802 ms | 269 | PASS |
| 390 × 844 | 816 ms (build), 795 ms (live site) | 248 | PASS |
| 768 × 1024 | 807 ms | 317 | PASS |
| 1280 × 800 | 826 ms | 247 | PASS |

The answer was visible without scrolling at all 8 widths (320, 360, 390, 430, 768, 1024, 1280 and 1440), on both the build and the live site.

### Screen and controls

| Check | Status | Evidence |
|---|---|---|
| One tap: Start listening → voice notice (first time) → listening | PASS | |
| Mic health shows "waiting to hear speech" until speech is recognised, then "Hearing speech" | PASS | |
| "No speech heard yet" (8 s) and "No speech recognised" (20 s) with Restart and Test microphone | PASS | Unit tests |
| Screen kept on while listening; re-acquired after returning | PASS | Unit tests (Wake Lock API stubbed) |
| Pause when the page is hidden; resume by itself within 2 minutes; not after 2 minutes; not after Stop | PASS | `tests/speech.test.ts` |
| Quick answer labelled "made on this device, not AI"; never labelled as Gemini | PASS | |
| Progressive AI: quick answer first, then the AI answer replaces it; slow AI (15 s) and daily limit keep the quick answer with a note | PASS | `tests/live-answers.test.ts` (AI calls stubbed) |
| AI-enhanced answers against the real Gemini service | BLOCKED | No Gemini key or paid tier on the live site |
| Copy, Read aloud (tap only), Shorter, Simpler English, Regenerate | PASS | Present under the answer; Shorter and Simpler make new local versions |
| Tagalog explanation of the question | PASS | Shown under the answer (always in the demo; one tap or the Tagalog switch on the live screen) |
| Resume evidence under the answer | PASS | "From your profile (used on this device)" |
| No page jump while scrolling; "New answer ready" chip instead | PASS | Code path tested in the browser; chip logic depends on recent scrolling |
| Transcript follows new words only when at its bottom | PASS | |
| No sideways scrolling, no script errors | PASS | 8 widths |
| Accessibility (axe, WCAG 2 A/AA) | PASS | 0 violations at 390 and 1280 px |

### Hands-free demonstration

| Check | Status |
|---|---|
| Interviewer asks 4 questions with the recorded voice; transcript word by word | PASS (voice playback itself NOT TESTED: the headless browser has no speakers) |
| Every question found by the real detector, including the follow-up and the paused question | PASS (browser check on the live site, and a unit test on the detector) |
| Candidate statement ignored | PASS |
| Tagalog meaning and evidence for each answer | PASS |
| Labelled "Simulated" (status bar, notice, question card, transcript) | PASS |

### Devices

| Device | Status | Notes |
|---|---|---|
| Real Android phone, Chrome, microphone | **NOT TESTED** | Browser automation cannot prove a physical microphone works |
| Real iPhone, Safari | **NOT TESTED** | Safari's speech recognition differs; the typing fallback stays available |
| Desktop Chrome with call-tab audio | **NOT TESTED** with a real call | The code is unchanged from v3.11.0 |

## Honest limits (shown in the app)
- **Same phone:** a browser on Android can't hear Zoom, Meet or Messenger audio from another app on the same phone, and the call app usually holds the microphone. The app says so and suggests a second device: run the call on a laptop or tablet with the speaker on, and keep the phone next to it.
- **No voice recognition:** speakers are not identified by voice. Without call audio, the app judges by wording. With call audio linked on a laptop, it compares the loudness of two channels.
- **Recognition:** Chrome and Edge send speech to the browser maker's service. InterviewMate stores no audio and no transcript.

## Real Android test (for the owner, 10 minutes)
1. Open https://app.interviewmate-ai.workers.dev in Chrome on an Android phone.
2. Tap **Open the interview demo**, then **Watch the demonstration**, with sound on. Check that you hear the interviewer and see four answers appear.
3. Go back and tap **Try the live copilot**, then **Start listening**. Accept the notice and allow the microphone.
4. Check that the status reads "Mic on · waiting to hear speech".
5. From a laptop or a second phone on speaker, play or read: "Tell me about yourself", then "Can you give me an example", then "What would you do if…" (pause 1 second) "…you missed a deadline".
6. Check each time that the status changes to "Hearing speech", the question appears, and an answer appears without a tap.
7. Lock the phone for 10 seconds and unlock it: listening should resume by itself. Switch to another app for 3 minutes: it should stay paused until you tap Resume.
8. Record the results here as PASS or FAIL, with the phone model and Chrome version.
