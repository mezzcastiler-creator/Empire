# Website review and fixes (v3.12.1)

Reviewed on 10 December 2026: https://app.interviewmate-ai.workers.dev

**How it was reviewed:**
- Every section was screenshotted at 390×844 (phone) and 1440×900 (desktop).
- Speed was measured on an emulated phone (slow 4G, CPU 4× slower). This is a headless browser, not a real handset.
- Accessibility was checked with axe (WCAG A/AA).
- Meta tags, share preview, robots, sitemap and legal pages were checked.
- The code behind each screen was read.

## Verdict

**What already works:**
- Clean, calm and readable, with no sloppy spacing, overflow or console errors.
- Honest copy: fictional samples are labelled, and no client results are invented.
- Good accessibility: 0 axe violations.
- Light on a phone: about 200 KB for the first screen.

**What was holding it back:**
- The Back button left the site.
- No privacy or terms pages, for a site that takes payments and reads resumes.
- A blank share preview.
- A long page that repeated itself.
- The product's best feature appears late on the page.

## Findings, by priority

| # | Finding | Why it matters | Fix | Status |
|---|---|---|---|---|
| 1 | Every screen lived at `/`. On Android, Back (or the back gesture) left the site entirely, and no screen could be shared or bookmarked | Most visitors are on phones, and Back is how they navigate. Leaving the site by accident loses the visitor | Each main screen has its own address (`/academy`, `/coach`, `/tools`, `/plans`, `/demo`, `/mic-test`, `/privacy`…). Back and Forward move between screens. Screens that need this visit's resume fall back to the setup step after a reload, because the resume is never saved | Fixed, tested |
| 2 | No privacy policy, terms or refund policy | The site takes payments (PayMongo expects these pages) and reads resumes and microphone audio (Philippine Data Privacy Act). It is also a trust signal | `/privacy`, `/terms` and `/refunds` pages in plain words. Each line matches what the code does: what is saved, where, who receives it, how to delete the account. Links added in the footer | Fixed, tested. **Owner: add a contact email and review the wording (see below)** |
| 3 | Sharing the link on Facebook or Messenger showed no image | In the Philippines most sharing happens on Facebook and Messenger. A link with no picture gets far fewer clicks | A 1200×630 share image, plus `og:url`, `og:image`, Twitter tags and a canonical URL | Fixed |
| 4 | The "A system for finding clients" card linked to the **microphone test** | Wrong destination: the visitor wanted client-finding help | Now opens the First Client Sprint tool | Fixed, tested |
| 5 | The page was about 21 phone screens long, with three separate "steps" sections (5 first steps, 3 steps, 4 steps) saying nearly the same thing | Repetition makes a page feel like a template and tires visitors before they reach pricing | Removed the 4-card "Four steps. One direction" stack (its four large spheres carried the least information). The phone page is 1,900 px shorter even with the new FAQ | Fixed |
| 6 | No answers to the questions beginners ask before paying or signing up | Unanswered doubts ("Is it really free?", "Can it hear Zoom?", "Is my resume saved?") stop sign-ups | 7 honest questions and answers before the final call, with Tagalog lines when Tagalog help is on. The same text is published as FAQ structured data | Fixed, tested |
| 7 | Fonts came from Google Fonts | An extra render-blocking request to two other servers, slow on mobile data. It also sends visitors' IP addresses to Google | Fonts are served from the site itself: three small files (Inter Tight Latin 45 KB, Instrument Serif italic 22 KB, a 1 KB file for the ₱ sign), preloaded in the page head and shown with `font-display: swap`. The security policy now allows fonts only from the site (`font-src 'self'`). Licences are in `src/assets/fonts/` | Fixed, tested |
| 8 | The hero subtitle (the largest text on a phone's first screen) faded in 0.6 s late, and the fonts swapped in after the first paint | That delays Largest Contentful Paint, the moment the page looks ready, and the font swap moved text | The subtitle shows with the first paint; the headline still rises. The page now paints once, complete, in its own fonts, with no layout shift. See the measured numbers below | Fixed, measured |
| 9 | The page title said nothing about virtual assistants | The title is the line people see in Google results | "InterviewMate AI — Become a virtual assistant, from beginner to client-ready" | Fixed |
| 10 | No `sitemap.xml`, and robots.txt had no sitemap line | Search engines find fewer pages | Added `sitemap.xml` and `robots.txt` | Fixed |
| 11 | The main heading read "beginnerto" to search engines and screen readers | Small, but it is the most important line on the page | A space added between the two lines | Fixed, tested |
| 12 | The setup screens (resume, job, review, mic test, profile) had no `h1`; their title was an `h2` | Screen readers and search engines use the `h1` to know what a page is about | The step title is now the page's `h1`, at the same size as before | Fixed, tested |

## Speed, measured

Emulated Pixel 7 phone, slow 4G (150 ms latency, 1.6 Mbps), CPU 4× slower, headless Chromium. This is not a real handset; real phones vary.

| | First paint (FCP) | Page looks ready (LCP) | Layout shift (CLS) |
|---|---|---|---|
| Live, before (v3.12.0) | 2.1–2.6 s | 3.0–3.5 s | 0.002 |
| Live, after (v3.12.1, 4 runs) | 2.84–2.97 s | 2.84–2.97 s | 0.000 |

- **Better:** the page looks ready sooner (LCP is one of Google's Core Web Vitals) and nothing moves after it appears.
- **Worse:** the very first paint comes about 0.3–0.7 s later. Before, the page first painted in a fallback font, then the fonts swapped and the subtitle faded in. Now the first paint is the finished page in its own fonts.
- Font setups compared locally, five runs each: Google Fonts (the old build), `optional` with preload, `optional` without preload, and `swap` with preload. An earlier deploy with `swap` and no preload measured a layout shift of 0.010. `swap` with preload gave the earliest finished page with the site's own fonts and no shift.
- `optional` without preload painted about 0.3 s sooner, but on slow connections it showed the system font instead of the brand fonts on the first visit. That was not taken.

## Not changed: decisions for the owner

1. **The hero shows a decorative sphere, not the product.**
   - The strongest feature (questions from your own resume, the live answer helper) first appears 5–8 screens down.
   - Recommendation: replace the sphere with a real product moment. One example is a short loop of "Question found → Answer ready" from the live screen.
   - Then make "Practise with your own resume" the second button.
   - This changes the brand's look, so it needs the owner's yes.
2. **The name and the promise pull in two directions.**
   - "InterviewMate" sounds like an interview tool, but the hero sells a VA course.
   - Pick one lead: either "learn VA from zero" with the interview tools as the edge, or "ace your VA interview" with the academy behind it.
3. **There is no proof from real people yet.**
   - Do not invent testimonials.
   - When real learners finish lessons or land a client, ask for a short quote and permission, then add a small section.
4. **There is no way to measure visitors.**
   - Cloudflare Web Analytics is free and uses no cookies. Turning it on adds a script and a line in the privacy policy, so it needs the owner's decision.
5. **No support email or refund rules are set yet.**
   - Set `VITE_SUPPORT_EMAIL`.
   - Decide the refund rules, for example within how many days and for what reasons. The refund page currently describes how refunds work, not who qualifies.
6. **Legal review.** The privacy, terms and refund pages are written plainly from what the code does. Have them checked before taking live payments.

## Other observations

- The "Interview setup" link in the top menu is unclear for beginners. "Use my resume" would say what it does.
- The landing CSS still contains styles for the removed stack section. They are unused and harmless.
