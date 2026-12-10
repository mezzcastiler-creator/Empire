# Site review, v3.13 (10 December 2026)

A full review of the live site, https://app.interviewmate-ai.workers.dev, after pay-by-QR shipped:
every page, on a phone (390 × 844) and a desktop (1440 × 900).

Statuses: **PASS**, **FAIL**, **BLOCKED**, **NOT TESTED**. All checks ran in a headless browser on
the live site. Headless phone emulation is not a real phone, so a test on a real phone is still needed.

## How the site was checked

| Check | Tool | Result |
|---|---|---|
| 15 addresses × phone and desktop: status, title, errors, broken images, sideways scroll, layout shift, load speed | Playwright crawl | PASS after the fixes below |
| Accessibility rules on every page | axe-core 4.14.1 | PASS: no serious or critical issues; the moderate ones found are fixed |
| Keyboard use: account window, phone menu, skip link, Back button | Playwright script | PASS after the fixes below |
| Tap everything on 9 pages (143 taps) looking for crashes | Playwright "monkey" script | PASS |
| Security headers, dependencies | curl, `npm audit` | PASS: CSP, nosniff, frame and referrer rules present; 0 known vulnerabilities |
| Type check, build, 532 tests | `npm run verify` | PASS |

Speed on the live site: largest content shows in 0.3 to 1.2 s, layout shift 0 on every page.

## What was wrong, why it mattered, and the fix

| # | Problem | Why it matters | Fix | Status |
|---|---|---|---|---|
| 1 | Every address sent the same title, description and canonical link (all pointing to the home page). | Google treats /academy, /plans and the rest as copies of the home page and may not list them. A link shared on Facebook or Messenger showed the same preview for every page. | The worker writes each page's own title, description, canonical link and link-preview tags into the page before sending it; the app updates them between screens. (`shared/page-meta.ts`) | Fixed: PASS |
| 2 | An address that does not exist showed the home page with status 200 ("soft 404"). | Search engines index mistyped and old links as more copies of the home page. Visitors with a broken link got no hint that it was wrong. | Status 404 with a "We can't find that page" screen and links to the home page, the Academy and the plans. Kept out of search results. | Fixed: PASS |
| 3 | Account window: focus stayed behind it, Escape did nothing, Tab walked out of it, focus was lost when it closed, and the page behind still scrolled. | Keyboard and screen-reader users could not use sign-in or payment properly. | Focus moves in, Tab stays inside, Escape closes, focus returns to the account button, the page behind is locked. | Fixed: PASS |
| 4 | Phone menu: Escape did not close it, and it stayed open behind the account window. | Same as above, plus a confusing double layer on phones. | Escape closes it (focus back on the menu button), and it closes when the account window opens. | Fixed: PASS |
| 5 | No "Skip to content" link. | Keyboard users had to tab through the whole header on every page. | Added as the first Tab stop. | Fixed: PASS |
| 6 | No main heading on /demo and /setup-check; heading levels skipped on /mic-test; no main region on /setup-check and /admin. | Screen readers use headings and regions to find their way. | One h1 per page, correct heading order, a main region on both pages. Text size unchanged. | Fixed: PASS |
| 7 | On /plans and /tools the scroll button on phones sat in the middle of the page, not on the screen, so most visitors never saw it. | It is there to tell phone visitors the page goes on. | The page's entrance animation left an invisible transform that pinned fixed items to the page. It no longer does, on any page. The button's tap area is now 44 px. | Fixed: PASS |
| 8 | The home description was 161 characters. | Google cuts it off around 155 to 160. | Shortened to 139 characters. | Fixed: PASS |
| 9 | /interview-setup was missing from the sitemap. | Search engines find pages faster through the sitemap. | Added. A test now keeps the sitemap and the list of public pages the same. | Fixed: PASS |

Tests added: `tests/page-meta.test.ts`, `tests/modal-dialog.test.ts`, new worker tests for 404s and
per-page tags, and route tests for the not-found screen.

## Still open

| Item | Status | What is needed |
|---|---|---|
| GCash payments | BLOCKED | QR payments stay closed until the owner's account is on the admin list. Needed: the email the owner signed up with on the site. Then they open by themselves within about 30 seconds. |
| End-to-end live payment (pay, send reference, approve, Pro switches on) | NOT TESTED | Can be tested once the admin is added, with one real small payment. |
| Test on a real phone (iPhone Safari and an Android phone) | NOT TESTED | Headless emulation is not a real phone. |
| Confirm-email on sign-up, and custom email sending (SMTP) | Owner decision | Turn on before a public launch, so fake emails cannot make accounts. See `docs/KNOWN-ISSUES.md`. |
| Support email shown on the site, written refund rules | Owner decision | Set `VITE_SUPPORT_EMAIL`, and decide the refund window. |
| Legal pages | Owner decision | Have a lawyer read Privacy, Terms and Refunds before launch. |
| Testimonials and results | Owner decision | Add only real ones, with permission. None are invented on the site. |
| Visitor analytics | Owner decision | None installed. Cloudflare Web Analytics needs no cookies, if wanted. |
| HSTS header | Low priority | Every `.dev` address, including workers.dev, is already HTTPS-only in browsers. Add it when moving to your own domain. |

## Note on the GCash number

The GCash number and the masked account name are shown in the pay panel, as the owner asked, so
anyone who opens it can see them. Scammers sometimes text numbers they find online pretending to be
GCash. GCash never asks for an MPIN or OTP by text or call.
