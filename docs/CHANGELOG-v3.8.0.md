# InterviewMate AI v3.8.0: Elite Career Studio

One codebase: the Deluxe design (3D pearl home page, motion system) merged with the v3.7.1 engineering (Supabase, PayMongo, server-side Pro content). Details of what came from where: `docs/MERGE-CHECKLIST.md`.

## Design
- New "pearl daylight" palette: pearl #FBFAFF, lavender #F1ECFF, royal violet #7654E8, deep violet #5030B5, midnight indigo #24234B, text #25233A, with lilac, aqua, orchid and champagne accents.
- Light surfaces for the Academy, lessons, career tools, plans and account screens. Midnight indigo only for the home hero, the live coach showcase, Pro cards, the Live Interview Studio console and the footer.
- Kept: real-time 3D pearl, glass chips, scroll reveals, the sticky phone showcase, stacking roadmap cards (now in four soft jewel tints), tilt cards, magnetic buttons, the serif accent and the Auto / Full / Reduced motion switch.
- New home sections: "15 tools for the work around the work" and "Start free. Go Pro when you're ready."
- The browser's address-bar colour and the first paint before styles load now use the new palette (indigo and pearl instead of near-black).
- New files: `src/bright.css` (app) and `src/components/landing/landing-bright.css` (home). The older sheets are untouched, so the change is easy to review or revert.

## Accounts (Supabase)
- Forgot password, reset password from the email link, email-confirmation link handling (tokens are removed from the address bar straight away), resend confirmation email.
- Profile tab: display name, payment history, invite code, sign out and account deletion (`/api/account-delete`, which needs the typed phrase `DELETE MY ACCOUNT`, uses the service role on the server only, and keeps payment amounts without the person's name).
- When Supabase is not connected, the dialog shows an owner setup panel instead of a form.

## Payments (PayMongo Hosted Checkout)
- `payment_attempts` table with select-own RLS, recorded when checkout starts (`docs/SUPABASE-UPGRADE-v3.8.sql`).
- Webhook logic moved into `netlify/lib/paymongo.ts` and covered by tests: signature, replay window, live/test mode, amount, currency, user id and plan period checks.
- `payment.failed` is recorded and never activates anything. Refunds mark the attempt refunded or partially refunded; only a full refund ends the paid period.
- Returning from checkout shows "Confirming your payment with PayMongo…" and polls until the server confirms. Visiting the success page alone never switches Pro on.
- Pending attempts older than 24 hours show as "not completed" (PayMongo sends no event for an expired checkout).
- New plans comparison page. Prices: Free ₱0, Pro ₱399 / 30 days, ₱3,990 / 365 days. Renewal is manual and explained everywhere a price appears.

## Pro content enforcement
- The 4 locked Practice Lab scenarios, 19 locked Interview Gym questions, 6 locked mock client projects and Graphic Design guide parts 4–15 now live on the server and are returned by `/api/academy-content` only after the active-Pro check.
- `tests/public-bundle.test.ts` checks the browser source and the built `dist/` for locked lesson, template, scenario, question, project and guide text, and for secret key values.

## Academy
- Graphic Design VA guide in the new 15-part format, with a clearly fictional client example and an original 9-scene video script.
- "Save lesson" bookmarks, quick links to the roadmap, Niche Finder, mock projects and all tools.
- Overlap audit of the 34 paths: `docs/ACADEMY-AUDIT-v3.8.md`.

## Career tools (new, all free, saved on the device)
Niche Finder, Skills Assessment, Learning Planner (30-day roadmap), Free Tools Directory, VA Dictionary, Mock Client Projects, Onboarding Simulator, Client Communication Studio, Portfolio Builder (Markdown export), Application Tracker (CSV export with formula protection), Job Safety Center, First Client Sprint (14 days), Bookmarks & Notes, Progress Dashboard and Download Center.

## Live Copilot
- No functional changes to listening, detection or answers. The session console is now midnight indigo, and the microphone guide and Pro lock got light, readable styles.

## Tests
- New: billing SQL on a real Postgres (PGlite) with Supabase-like roles, webhook rules, auth email links, career tool logic, and the public bundle scan. 14 test files, 183 tests.
- `npm run verify` now builds before testing, so the `dist/` scan always runs.
