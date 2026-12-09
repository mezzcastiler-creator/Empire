# v3.7.0 — What changed and why

## 1. Free preview vs Pro
**Problem:** The previous release made too much of the Academy accessible without payment, so the Pro plan did not have a strong reason to exist.

**Change:** Free is now a sample experience. Learners can see every niche and try a small number of original lessons and tools. Pro unlocks the complete curriculum, practice, templates, client launch tools, and the live interview copilot with automatic question detection plus a local profile-based answer coach. Paid Gemini adds optional generative analysis and answers.

**Why:** A free visitor can understand the quality and teaching style, but cannot complete the entire career programme without subscribing.

## 2. Server-side premium content
**Problem:** Hiding lesson cards in React would not protect premium content if all lesson text was still shipped in the public JavaScript bundle.

**Change:** The public bundle now contains only preview lessons, course outlines, and template titles. Full lesson bodies and template content are stored in `netlify/lib/academy` and returned only by `/api/academy-content` after the server verifies active Pro membership.

**Why:** This creates a real access boundary rather than relying only on a front-end lock. The endpoint is private/no-store and requires a valid signed-in session plus active subscription.

## 3. Login and registration
**Problem:** The old screen showed fields even though Supabase was not connected. The user could type into a form that could not create an account.

**Change:** If Supabase is not configured, the app shows a setup explanation and hides the password form.

**Why:** It prevents confusion and avoids collecting passwords that cannot be processed.

**Still required:** Supabase project, SQL setup, URL/key configuration, email confirmation, and Netlify redeploy.

## 4. Payment
**Problem:** The old plan button only said "Setup pending", without telling the owner which provider connection was missing.

**Change:** The public billing status endpoint reports the two required checks without exposing secrets: Supabase and PayMongo. It separately reports whether optional paid Gemini enhancement is configured.

**Why:** Checkout must not collect money until account identity and payment verification are ready. The local live-interview coach works without a model API, so the owner can launch the paid Academy without ongoing Gemini costs.

**Still required:** Supabase setup, PayMongo merchant activation, test/live API key, webhook signing secret, and end-to-end test payment.

## 5. Gemini free vs paid
**Problem:** The previous interface showed a generic Gemini limit message, which looked like the app was broken.

**Change:** The app explains that free-tier Gemini is only for synthetic demo content. Real resumes and private interview profiles must not be sent through the unpaid tier. If the owner wants generative AI on real profiles, paid Gemini is required; the local profile-based interview coach remains available without an AI API.

**Why:** Google's unpaid Gemini API terms allow submitted prompts and responses to be used to improve products and may be reviewed by humans. Google says not to submit sensitive, confidential, or personal information. Paid API prompts and responses are not used to improve Google's products under the published terms.

## 6. Interview listening
**Problem:** Asking the learner to click "Interviewer" or "I'm answering" during a live call adds cognitive load and can make them miss the question.

**Change:** The Live Copilot listens continuously and flags question-like phrases. High-confidence questions are answered automatically by default; uncertain fragments still wait for review.

**Limitation:** Standard browser speech recognition does not provide speaker diarization. The app cannot reliably know which human voice is speaking; it uses the wording of the transcript to distinguish likely questions from ordinary statements.

## 7. Microphone diagnostics
**Problem:** "Microphone opened but no speech was recognised" did not distinguish a microphone hardware issue from a browser transcription issue.

**Change:** Added a separate sound-level meter using the microphone stream and Web Audio. Then the existing speech test checks whether browser speech-to-text returns words.

**Why:** If the meter moves but speech recognition returns nothing, the microphone is receiving sound and the issue is likely the browser speech service, language, network, or audio routing.

## 8. Navigation and responsive layout
**Problem:** Opening another lesson or classroom item could leave the user scrolled halfway down the previous lesson. The mobile readiness card also squeezed long text beside a wide badge.

**Change:** Academy navigation scrolls to the top; classroom lesson selection scrolls the player into view; the sticky listening bar is shorter on mobile; readiness cards use a two-column mobile layout with the badge on its own row.

**Why:** Learners should always know where a new lesson starts, and mobile text must remain readable.

## 9. What remains before launch
- Connect Supabase and run the SQL.
- Configure PayMongo test mode and webhook.
- Optionally configure paid Gemini for private-profile generative AI; the Pro local interview coach does not require it.
- Test account confirmation, sign-in, subscription activation, refund, and Pro content locks.
- Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in Netlify or another build environment.
- Test on a real Android phone and a desktop browser.
