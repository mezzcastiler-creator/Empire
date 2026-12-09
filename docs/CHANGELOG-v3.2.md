# InterviewMate AI v3.2: premium redesign

Visual and UX upgrade on top of v3.1. Backend, AI, verification, microphone engine and privacy rules are unchanged, except for one new optional `style` field.

## New
- Signature 3D AI orb (CSS 3D, no library) with idle / listening / processing / answering states.
- Homepage: hero ("Your next interview. Your best answer."), live readiness indicator, two primary actions, four feature sections with scroll reveals, and a motion preference (Auto / Full / Reduced).
- Premium light design system: new palette, Inter Tight display type, glass surfaces, page transitions (see `docs/DESIGN.md`).
- Live interview workspace:
  - Sticky session bar: timer, mic state, listening state, connection (online/offline + AI status), Pause / Resume / Stop.
  - Calm orb and speech-activity waveform.
  - "Hearing" panel and a confidence meter on detected questions.
  - Large answer card with verified phrases underlined.
  - **Shorter answer** and **Simpler answer** buttons (real AI requests).
  - Earlier answers collapsed below.
- Resume upload: new drop zone with format chips, and real extraction progress (page by page for PDFs) using the existing parser.
- Four-step flow indicator: Resume → Job → Review → Interview.
- Dashboard: orb header and profile summary chips.
- Demo: orb follows the simulation state; hero answer with Shorter / Simpler.
- Motion modes: automatic "lite" fallback on low-powered devices, full `prefers-reduced-motion` support.

## Backend
- `CopilotRequest.style`: `"default" | "shorter" | "simpler"` (validated; unknown values become `"default"`). It adds one style rule to the prompt; source and verification rules are unchanged, and the free-tier gate still applies.

## Fixes found during testing
- Scroll reveals could stay invisible after a fast fling; a scroll fallback now reveals them.
- An 11px label was raised to 12px; the brand button now meets the 44px tap-target size.

## Verification
- `npm ci`, `npm run typecheck`, `npm test` (114 tests), `npm run build`: all pass.
- 63 functional browser checks (v3.1 suite) and 67 redesign checks pass: 360/390/430px layouts with no horizontal scroll and no text under 11.5px, orb states, reduced-motion and low-power fallbacks, session timer, Pause/Stop, offline status, Shorter/Simpler requests, upload progress and dashboard.
