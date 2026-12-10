# v3.13.1: site review fixes

Released 10 December 2026. Full review and statuses: `docs/SITE-REVIEW-v3.13.md`.

## Search engines and link previews
- Each page address has its own title, description, canonical link and link-preview tags. The
  Cloudflare worker writes them into the page before sending it; the app updates them between
  screens. One list in `shared/page-meta.ts` feeds both, and tests keep it in step with the app's
  addresses, `index.html` and `public/sitemap.xml`.
- Addresses that are not pages answer **404** with a "We can't find that page" screen, and are kept
  out of search results. /admin, /setup-check and /interview are also kept out (noindex).
- /interview-setup added to the sitemap. Home description shortened to fit search results.

## Keyboard and screen readers
- Account window: focus moves in, Tab stays inside, Escape closes, focus returns to the account
  button, and the page behind does not scroll (`src/lib/useModalDialog.ts`).
- Phone menu closes with Escape and when the account window opens.
- "Skip to content" link as the first Tab stop.
- One h1 on /demo and /setup-check, correct heading order on /mic-test, a main region on
  /setup-check and /admin.

## Layout
- The page entrance animation no longer leaves a transform behind, so fixed items inside a page stay
  on the screen. This fixes the phone scroll button on /plans and /tools, which sat in the middle of
  the page. Its tap area is now 44 px.

## Not changed
- Payments, sign-in, Pro rules and stored data are unchanged.
- QR payments still open only once an admin account exists.
