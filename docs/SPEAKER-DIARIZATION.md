# Speaker diarization: investigation (not implemented in v3.1)

**Goal:** answer only the interviewer's questions, never the candidate's own words.

## Why the current version can't do it
The browser Web Speech API returns plain text with no speaker labels. Any "interviewer-only" claim built on it would be guesswork, so v3.1 uses confirmation, confidence scoring and a manual **I'm answering** toggle instead.

## Real options

| Option | How it would work | Trade-offs |
|---|---|---|
| **Streaming STT with real-time diarization** (e.g. Speechmatics, Deepgram) | Browser captures mic audio (`getUserMedia` + `AudioWorklet`), streams it over a WebSocket to the provider using a short-lived token minted by a Netlify Function. The provider returns words with speaker labels. | Costs money after free credits. Audio goes to another third party (needs a new consent notice). On one phone mic, the interviewer comes from a speaker, so labels can be less accurate. Must be verified with real recordings. |
| AssemblyAI streaming | Same architecture. | Competitor comparisons say diarization is batch-only or a paid add-on for streaming. Verify current docs before choosing. |
| **Enrol the candidate's voice** | Record ~10 s of the candidate, then treat the other voice as the interviewer. | Needs a provider that supports speaker identification and secure handling of a voice sample (biometric data). Higher privacy burden. |
| Two-channel audio (desktop only) | Tab audio (interviewer) via `getDisplayMedia` on one channel, microphone (candidate) on another, so no diarization is needed. | Desktop Chrome/Edge only; not available on Android Chrome. |
| Gemini audio models | Send short audio clips for transcription plus speaker labelling. | Batch-style latency; free-tier data-use terms apply to the audio. |

## Recommended next step
Prototype **two-channel desktop capture** (most reliable, no diarization guessing) and, separately, one streaming diarization provider with free credits. Measure, on real interview-style recordings: question recall, false triggers from the candidate, and added latency. Only enable "interviewer-only" wording if the measured false-trigger rate is low.

## New option to evaluate (not implemented)

Google now documents `gemini-3.5-transcribe-live` for real-time streaming transcription and `gemini-3.5-transcribe` for prerecorded audio. The prerecorded model supports speaker diarization and word-level timestamps; do not assume the live streaming endpoint returns speaker labels unless its current API schema explicitly confirms that. A future prototype should compare this against browser Web Speech on the same recorded test set, measure end-to-end latency and diarization errors, and use explicit consent before sending audio to Google. This requires a separate audio-streaming implementation and is not part of v3.1.
