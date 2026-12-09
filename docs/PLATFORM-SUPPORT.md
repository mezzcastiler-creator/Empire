# What works where (v3.1)

Honest support matrix for the Live Interview Copilot. "Tested" means automated browser tests with a simulated recogniser. Real microphones on real devices still need manual testing (see the checklist at the bottom).

## Live listening

| Setup | Works? | Notes |
|---|---|---|
| **Interview on a laptop or tablet, InterviewMate open in Chrome on your Android phone nearby** | ✅ Recommended | The phone's microphone hears the interviewer from the laptop speaker. Use **I'm answering** while you speak and keep **Confirm before answering** on. |
| Interview call on speakerphone on another device, InterviewMate on your phone | ✅ | Same as above. |
| **Zoom/Meet/Teams app on the same Android phone as InterviewMate** | ❌ Not supported | The call app normally holds the microphone, and Android pauses web pages you switch away from. InterviewMate also stops listening when its page is hidden (privacy protection). A website can't read another app's internal audio. |
| Zoom in Chrome on a desktop, InterviewMate in another tab on the same computer | ⚠️ Partly | The page stops listening when its tab is hidden. Use a separate window side by side so both are visible, or use your phone as the listener. |
| Desktop Chrome/Edge, interview on a separate device | ✅ | Web Speech recognition is supported. |
| Firefox, some in-app browsers (e.g. opening the link inside a chat app) | ❌ Listening | No Web Speech recognition. You can still **type questions**, and everything else works. Open the link in Chrome. |
| Samsung Internet | ⚠️ Unverified | May support Web Speech. Run the **Mic Test** first. |
| Claude artifact preview | ❌ Listening | The preview frame blocks the microphone. Use the deployed Netlify site. |

## Speech recognition provider
InterviewMate uses the browser's Web Speech API. In Chrome, audio is processed by Google's speech service; in Edge, by Microsoft's. Other browsers don't always say. InterviewMate's servers never receive audio. Only the **text** of the question you choose to answer and a short preceding transcript context are sent to the AI.

## Speaker identification
Web Speech gives one unlabelled stream of text, so it can't tell the interviewer from you. v3 doesn't claim to. Instead it uses:
- **Confirm before answering** (default): every detected question waits for your tap.
- **Confidence scoring**: likely vs uncertain, with reasons shown ("sounds like you speaking"…).
- **I'm answering** toggle: your own speech is shown but never used for detection.
- **Auto mode (experimental)**: only "likely" detections are answered automatically.

On the Gemini free tier, the server additionally accepts only the built-in fictional profile and the fixed scripted demo questions; arbitrary live transcripts are blocked. A paid Gemini tier is required for custom real-interview questions. See `SPEAKER-DIARIZATION.md` for real diarization options.

## Future audio sources (investigated, not implemented)
- **Desktop Chrome/Edge tab audio**: `getDisplayMedia()` can capture a shared tab's audio after the user picks the tab in Chrome's share dialog. Chrome for Android does **not** support `getDisplayMedia()`, so this is desktop-only. It would need a streaming speech-to-text service, because Web Speech only listens to the microphone.
- **Native Android app**: Android's playback-capture API requires a native app and the system screen-capture consent dialog. Apps can opt out of being captured, and voice-call audio is generally not capturable. It is **not** possible from a website and is not faked here.

## Manual test checklist for a real device
1. Open the deployed site in **Chrome on Android**, then go to **Test my microphone**.
2. Step 1: say the sentence and confirm the actual transcript appears and the recognition row turns green.
3. Step 2: play a question from another device's speaker and check the detection label.
4. Step 3: generate an AI answer and note the measured time. Repeat 5 times and write down the times.
5. In Live mode, run a mock interview with a friend on a laptop call. Count missed questions and false detections, with and without **I'm answering**.
