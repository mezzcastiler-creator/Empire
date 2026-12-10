# v3.12.1: website review fixes

Released 10 December 2026. The full review, with the reason for each change and the speed numbers, is in `docs/WEBSITE-REVIEW-v3.12.1.md`.

## Navigation
- Each main screen has its own address: `/academy`, `/tools`, `/coach`, `/plans`, `/demo`, `/mic-test`, `/setup-check`, `/privacy`, `/terms` and `/refunds`.
- The resume upload step is `/interview-setup`. The later interview steps share `/interview`.
- Back and Forward move between screens instead of leaving the site.
- Payment and sign-in return links keep their query string, so they work as before.
- After a reload, a screen that needs this visit's resume opens the resume step. The resume is never saved.
- New: `src/lib/routes.ts`, `tests/routes.test.ts`.

## Trust and legal
- New Privacy, Terms and Refunds pages (`src/components/LegalPage.tsx`), linked from the footer. Each line matches what the code does.
- Optional `VITE_SUPPORT_EMAIL` sets the contact address on those pages. Without it, the pages point to My account.

## Landing page
- A FAQ with 7 questions (`src/components/landing/faq.ts`), with Tagalog lines when Tagalog help is on, and FAQ structured data.
- The "A system for finding clients" card opens the First Client Sprint. It used to open the mic test.
- Removed the repeated "Four steps. One direction" section. The phone page is about 1,900 px shorter.
- The main heading has a space between its two lines. It used to read "beginnerto".
- The hero subtitle shows with the first paint instead of fading in late.

## Sharing and search
- New title, canonical URL, `og:url`, `og:image` (`public/og.jpg`, 1200×630) and Twitter tags.
- New `public/sitemap.xml` and `public/robots.txt`.
- Setup screens (resume, job, review, mic test, profile) now have one `h1` each, at the same size as before.

## Fonts and security
- Fonts are self-hosted: Inter Tight Latin, a one-glyph file for the ₱ sign, and Instrument Serif italic. Licences are in `src/assets/fonts/`.
- The fonts are preloaded at build time (`vite.config.ts`) and use `font-display: swap`. Font files are never inlined as `data:` URLs.
- The security policy allows fonts and styles only from the site (`font-src 'self'`). Google Fonts hosts are removed.

## Checks
- `npm run verify`: typecheck, build, and 481 of 481 tests in 33 files. PASS
- Page checks on the live site at phone (Pixel 7) and desktop sizes: 50 of 50. PASS
- axe accessibility check on the landing page: no violations. PASS
- Slow 4G phone emulation on the live site: first paint and page ready at 2.84–2.97 s, layout shift 0.000. Before: page ready at 3.0–3.5 s, layout shift 0.002. The first paint is about 0.3–0.7 s later than before. Headless emulation, not a real phone.
