# Performance report (v3.11.1)

Statuses: **PASS**, **FAIL**, **BLOCKED**, **NOT TESTED** only.

## Method
- **Bundle sizes:** `vite build` output, minified, with the gzip size Vite reports.
- **Load test:** Playwright Chromium, home page, `vite preview` on the same machine.
  - "Phone" is the Pixel 7 profile (touch, 412 px, DPR 2.6) with the CPU slowed 4× and the network limited to 9 Mbps down with 85 ms latency.
  - "Desktop" is 1440 × 900 with no throttling.
- **Before:** commit `beee2b7`, built the same way. **After:** this release.
- These are lab numbers on one machine. A real phone on a real network will differ, so real-device performance is **NOT TESTED**.

## Results

| Measure | Before | After | Status |
|---|---|---|---|
| Main JavaScript file (build) | 591.96 KB · 182.59 KB gzip | 349.78 KB · 108.44 KB gzip | PASS (−41% gzip, and it now also contains the new demo engine) |
| Phone: JavaScript downloaded for the home page | 310 KB (2 files, incl. three.js) | **105 KB** (1 file) | PASS (−66%) |
| Phone: three.js 3D pearl | downloaded and running (136 KB gzip + GPU work while scrolling) | not downloaded; CSS pearl | PASS |
| Phone: Lenis smooth scroll | bundled in the main file | not downloaded; native scrolling | PASS |
| Phone: first contentful paint (lab) | 1132 ms | 1048 ms | PASS (mostly stylesheet and font bound) |
| Phone: DOMContentLoaded (lab) | 469 ms | 411 ms | PASS |
| Desktop: JavaScript for the home page | 310 KB | 244 KB (3D pearl and smooth scroll kept) | PASS |
| Stylesheet | 307 KB · 62 KB gzip | 307 KB · 62 KB gzip | unchanged on purpose (one stylesheet, same cascade, so nothing looks different) |

## What changed
1. **Every screen except home loads on first use** (`src/App.tsx`: `React.lazy` for 12 screens, plus the 3 that were already lazy).
   - The live screen is 33 KB, the demo 27 KB, the account window 22 KB, the mic test 17 KB, and so on.
   - Their stylesheets stay in the first stylesheet in their original order, so styles can't shift when a screen loads.
2. **No three.js on phones** (`Pearl.tsx`).
   - On touch screens up to 760 px wide, the CSS pearl stays. Turning on "full motion" in the home page's motion setting still brings the 3D pearl back.
   - Desktops still get the 3D pearl after the page has painted. It still pauses when off-screen or in a background tab.
3. **Lenis loads only where it is used** (`useLuxe.ts`): desktops with a mouse and full motion.
4. **No forced re-layout on scroll** (`useLuxe.ts`). The home page's scroll effects used to read a position, write a style and read again for each element. Now they read every position first, then write all styles, and skip cards far off-screen.
5. **Live screen:**
   - The transcript follows new words with an instant scroll, only when the reader is at its bottom. There is no animated scrolling per word, and the page itself never moves for a transcript update.
   - A new answer is scrolled to once, and not at all while the person is scrolling.
   - Screen changes jump to the top at once.
   - With reduced or lite motion, page scrolling is never animated.
6. **PDF.js and mammoth** were already loaded only when a resume file is chosen. Unchanged.

## Not done
- Real Android device profiling (Chrome DevTools remote): NOT TESTED.
- Splitting the 307 KB stylesheet per screen was left out on purpose. It would change the cascade order and risk visual regressions for about 60 KB gzip.
- Self-hosting the Google font (one external request) is a possible next step.
