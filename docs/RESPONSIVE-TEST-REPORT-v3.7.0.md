# Responsive review — v3.7.0

## Source-level review performed
- Mobile account plans remain a single-column stack; the Pro plans and setup checklist are readable in the same scrollable account panel.
- The microphone readiness rows use a two-column mobile layout (`26px minmax(0,1fr)`) and place the status badge on a separate row so it cannot compress the description into a narrow column.
- The live-listening status strip uses one horizontal, scrollable row of pills on narrow screens; the third provider-status pill is hidden in the sticky strip to reduce height. The manual speaker-selection controls were removed.
- Academy course cards, the free/pro banner, and the Client Launchpad preview collapse to one column below 720px.
- The Classroom player has a scroll offset so a selected lesson is not hidden under the sticky header.
- Academy route/tab/lesson state changes call `window.scrollTo({ top: 0, behavior: "smooth" })`.

## Breakpoints reviewed in CSS
- 320px: narrow phone rules
- 390px: common Android phone width
- 640px: account, microphone, and listening-control compact rules
- 720px: Academy, membership, and launch preview single-column rules
- 768px: tablet layout
- 1440px: desktop layout

## Not yet verified
The full Vite app was not built because dependency installation timed out in this environment. A full React browser render, automated interaction tests, and physical Android tests were therefore not completed. Do not treat this source-level review as a passed end-to-end responsive test. Run `npm ci`, `npm run build`, then test the Netlify deploy preview on a real phone, tablet, and desktop before replacing production.
