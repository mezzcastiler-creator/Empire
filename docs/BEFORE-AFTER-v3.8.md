# Before and after: v3.8 Elite Career Studio

"Before" is the Deluxe build (the dark design that came with the design zip). "After" is v3.8 from this source. All screenshots were taken in headless Chromium from a production build (`vite build` + `vite preview`). They are not from a real phone. The 3D pearl looks greyer here than on a real device because headless Chromium draws WebGL in software.

## Home page, first screen

| | Phone (390 × 844) | Desktop (1440 × 900) |
|---|---|---|
| Before (Deluxe) | ![Before, phone](previews/v3.8/before-phone.jpg) | ![Before, desktop](previews/v3.8/before-desktop.jpg) |
| After (v3.8) | ![After, phone](previews/v3.8/after-phone.jpg) | ![After, desktop](previews/v3.8/after-desktop.jpg) |

What changed: the near-black background is now midnight indigo inside a rounded hero panel. Below the hero, the page switches to pearl and lavender (roadmap cards, career tools, plans), and goes back to indigo only for the live coach showcase, the Pro plan card and the footer.

## Mobile (390 px)

| Career tools | Academy | Plans | Live Interview Studio |
|---|---|---|---|
| ![Tools](previews/v3.8/mobile-tools.jpg) | ![Academy](previews/v3.8/mobile-academy.jpg) | ![Plans](previews/v3.8/mobile-plans.jpg) | ![Copilot](previews/v3.8/mobile-copilot.jpg) |

## Tablet (768 px)

| Home | Academy | Plans | Career tools |
|---|---|---|---|
| ![Home](previews/v3.8/tablet-home.jpg) | ![Academy](previews/v3.8/tablet-academy.jpg) | ![Plans](previews/v3.8/tablet-plans.jpg) | ![Tools](previews/v3.8/tablet-tools.jpg) |

## Desktop (1440 px)

| Academy | Plans |
|---|---|
| ![Academy](previews/v3.8/desktop-academy.jpg) | ![Plans](previews/v3.8/desktop-plans.jpg) |

| Career tools | Live Interview Studio |
|---|---|
| ![Tools](previews/v3.8/desktop-tools.jpg) | ![Copilot](previews/v3.8/desktop-copilot.jpg) |

## What works, before and after

| Area | v3.7.1 engineering source | Deluxe design build | v3.8 (this source) |
|---|---|---|---|
| Look | Older landing page | Dark, cinematic | Pearl and lavender, indigo for showcase areas |
| 3D pearl, motion, scroll effects | No | Yes | Yes |
| Supabase sign-in and registration | Yes | Partial | Yes, plus forgot/reset password, email link handling, profile, delete account |
| When Supabase is not connected | Setup notice, no form | Not audited | Setup checklist and live config status, no form |
| PayMongo checkout and signed webhook | Yes | No | Yes, plus failed payments, refunds, payment history, expiry display, tests |
| Pro only after a verified webhook | Yes | No payments | Yes (tested) |
| Locked lessons kept off the public bundle | Lessons and templates only; Practice Lab and Interview Gym were hard-coded in the bundle | No, whole library in the bundle | All locked lessons, templates, scenarios, questions, mock projects and guide parts. Checked by a test |
| Plans comparison page | No | No | Yes |
| Career tools | Client Launchpad and Interview Gym | Same | 15 tools plus the two above |
| 15-part niche guide | No | No | Graphic Design VA only |
| typecheck / tests / build | Never run, 2 type errors | Run | All pass: 14 test files, 183 tests |
