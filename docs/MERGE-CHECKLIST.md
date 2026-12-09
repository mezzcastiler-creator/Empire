# Feature merger checklist: Deluxe design + v3.7.1 engineering

Merge base: v3.6.0 import (`7b534c2`). Deluxe design line: `c523d62`. v3.7.1 engineering line: branch `import-v371`.
Merge commit: `3f0d5c5`. There were three conflicts (`src/App.tsx`, `src/components/Landing.tsx`, `tests/academy.test.ts`), and each was resolved by hand.

Key: **Kept** means it works and was carried over. **Fixed** means it was broken in one source and was repaired. **Added** means it is new in this release. **Gap** means it is still missing. Every Gap is listed in `docs/QA-REPORT.md`.

## Which source each part came from

| Area | Deluxe (design reference) | v3.7.1 (engineering) | Result |
|---|---|---|---|
| Landing page, 3D pearl, scroll engine, motion modes | Yes | Old landing | **Kept from Deluxe.** v3.7.1's free/Pro copy was moved into it |
| Academy content split (public preview vs server-only full library) | No (whole library shipped in the bundle) | Yes | **Kept from v3.7.1** |
| `/api/academy-content` with a server-side Pro check | No | Yes | **Kept** |
| Supabase sign up / sign in / refresh / sign out | Partial | Yes | **Kept**, then extended (see below) |
| PayMongo checkout + signed webhook + idempotent RPCs | No | Yes | **Kept**, then extended |
| `ProFeatureGate` (checks `/api/billing-status` before opening Pro screens) | No | Yes | **Kept** |
| Cloud learner progress (`/api/learner-progress`) | No | Yes | **Kept** |
| Lazy-loaded Academy chunk | Yes | No | **Kept from Deluxe**, now with the `onUpgrade` wiring from v3.7.1 |
| TypeScript build | Clean | 2 type errors (`AcademyStudio` missing `useRef` import; `LiveCopilot` widened `kind` to `string`) | **Fixed** |
| `typecheck` / `test` / `build` run | Run | Never run (`DELIVERY-STATUS-v3.7.1` says so) | **Run after the merge**. Results are in the QA report |

## What the audit found, by part of the brief

### Part 3: Accounts (Supabase)
- Kept: register (with an email-confirmation-needed state), password sign-in, session restore through the refresh token, sign-out, referral codes, profiles/subscriptions/learner_progress tables with RLS (select-own; writes only through the service role).
- **Gap → Added:** forgot password (`/auth/v1/recover`), the reset-password screen (recovery link → `PUT /auth/v1/user`), handling of the email-verification redirect, resending the verification email, profile name update, account deletion (`/api/account-delete`, service role on the server), and an owner configuration status panel.
- Kept: when Supabase is not configured, the account dialog shows a setup notice instead of a working-looking form.

### Part 4: Payments (PayMongo)
- Kept: hosted checkout session, an Idempotency-Key from a client UUID, an allow-list of payment methods (default `qrph`), signature verification on the raw body with a 5-minute tolerance, a live/test key vs `livemode` check, amount and currency checks against both the plan and the metadata, idempotent `process_interviewmate_payment` that extends from `greatest(current_end, now())` (in v3.8 the webhook calls `interviewmate_record_payment` from the upgrade SQL instead: same rules, and it also records the attempt), and full-refund cancellation.
- **Gap → Added:** a `payment_attempts` table (`docs/SUPABASE-UPGRADE-v3.8.sql`) and a server endpoint (`/api/billing-history`) so members can see paid, failed and refunded attempts; handling of `payment.failed`, recorded but never activating anything; verification polling on the success URL (Pro is shown only after `/api/billing-status` says active); a clear cancelled/expired notice; manual-renewal wording (QR Ph and e-wallets are one-time payments, with no auto-renew claim); and a membership comparison page.

### Part 4: Server-side Pro enforcement
- Kept: full lessons and templates are served only by `/api/academy-content` after `requireActivePro`.
- **Gap → Fixed:** the full Practice Lab scenarios and the full Interview Gym question bank were hard-coded in `AcademyStudio.tsx`, so they shipped to every visitor. They now live on the server. The public bundle holds only the free samples.
- **Gap → Added:** a test that scans `dist/` after the build for locked lesson and template text.

### Part 5: Academy
- Kept: 34 paths, 88 lessons, 31 templates (full library on the server), Start Here course, niche starter kits, quiz, practice workspace, Video Classroom (on-device narration of original lesson text, no embedded third-party videos).
- **Added:** the 18-step "Zero to Your First VA Client" journey, a 30-day roadmap, the 15-part lesson format, and a full-depth Graphic Design VA guide written in that format.
- **Gap (content volume):** the other 33 niches still use their existing depth. They were not all rewritten into the 15-part format. This is listed in the QA report.

### Part 6: Career tools
- Before: only the Client Launchpad (offer, outreach and portfolio brief) and the Interview Gym existed.
- **Added:** a Career Tools hub with all 15 tools working on the device (local storage, nothing sent to a server).

### Part 7: Live Copilot
- Kept: no Interviewer / "I'm answering" buttons. Automatic listening with likely / uncertain / reject scoring. Auto-answer for likely questions, confirm for uncertain ones. Pause, stop, regenerate in three styles, copy, earlier answers, manual question entry, interviewer language. Honest notes (no voice identification; Zoom/Meet audio on the same Android phone cannot be captured).
- Kept: Mic Test separates the input level meter from the speech-recognition test and the question-detection test.

### Part 8: Gemini
- Kept: local coach works without AI. Real profiles never go to the free Gemini tier (the server blocks this unless `GEMINI_TIER=paid`). The paid tier requires active Pro. Quotas use Netlify Blobs.

### Part 10: Backend functions (all preserved)
`academy-content`, `billing-plans`, `billing-status`, `create-checkout`, `paymongo-webhook`, `copilot-suggest`, `learner-progress`, `generate`, `fetch-page`, `status`. Added: `account-delete`, `billing-history`. The locked Practice Lab, Interview Gym, mock projects and guide parts are served by the existing `academy-content` function (no separate studio function).

## Duplicates removed or avoided
- There are now one membership comparison and one plan list (shared constants), instead of separate copies in AccountCenter, AcademyStudio "Membership" and the landing page.
- The Academy home numbers (34 / 88 / 31) come from `src/academy/counts.ts`, and a test pins them to the server library.
- The 15 career tools are described once (`src/careers/catalog.ts`) and used by both the home page and the tools hub.
- The 34-path overlap audit is in `docs/ACADEMY-AUDIT-v3.8.md`. No path was deleted; overlapping paths were given clear, different jobs.
