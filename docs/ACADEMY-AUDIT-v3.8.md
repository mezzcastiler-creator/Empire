# Academy audit: 34 learning paths (v3.8)

The full library has 34 paths, 88 lessons and 31 templates. It lives on the server (`netlify/lib/academy/`); the browser gets only the free preview. A test (`tests/academy.test.ts`) pins these numbers.

## Beginner route

| Step | What | Where |
|---|---|---|
| 1 | Start Here: Zero to Your First VA Client (18 lessons, first 3 free) | Academy → Start Here |
| 2 | 30-day roadmap, one hour a day (free) | Career tools → Learning Planner |
| 3 | Pick a niche (free) | Career tools → Niche Finder |
| 4 | Practise on fictional briefs (2 free, 8 with Pro) | Career tools → Mock Client Projects |
| 5 | First Client Sprint, 14 days (free tool; the matching path has 1 free sample lesson, the rest is Pro) | Career tools → First Client Sprint |

## Overlap review

No path was deleted, because each one still teaches a different job. Where two paths cover similar ground, the table says which path owns which part.

| Paths that overlap | Shared ground | Who owns what |
|---|---|---|
| `start-here-zero-to-va` · `first-client-roadmap` · First Client Sprint tool | Offer, portfolio, applications | Start Here gives the overview. The Sprint path is the follow-on with the detailed offer, proof and application work. The tool is the day-by-day checklist. |
| `freelance-growth` · `client-discovery` | Service offer | Freelance growth: positioning and outreach. Client discovery: calls, scope and proposals. |
| `portfolio-proof` · `first-client-roadmap` | Portfolio | Portfolio path teaches how to build honest samples. The Sprint uses them. |
| `job-search` · `first-client-roadmap` | Applications | Job search: reading posts, scam checks, tracking. The Sprint: sending a focused first batch. |
| `content-email` · `crm-email-va` | Email campaigns | Content & email: writing and campaign QA. CRM: records, segments and list hygiene. |
| `ecommerce` · `amazon-marketplace-va` | Product data, orders | E-commerce: own-store operations. Marketplace: catalogue rules and stock on a marketplace. |
| `automation-va` · `ai-research-workflows` · `data-research-va` | AI and research | Automation: no-code workflows. AI research: supervised AI drafting and fact checks. Data research: manual sourcing and verification. |
| `customer-support` · `customer-success-onboarding` | Client communication | Support: tickets and escalation. Customer success: a new client's first weeks. |
| `va-foundations` · `google-workspace` · `remote-communication` | Basics | Foundations: work habits. Workspace: the tools. Remote communication: writing and feedback. |
| `executive-assistant` · `travel-concierge-va` | Calendars, travel | Executive assistant: inbox and calendar for a leader. Travel: itineraries and bookings research. |

## 15-part niche guide format

The 15-part format (`src/academy/studio-types.ts`, `GUIDE_FORMAT`) is written at full depth for **Graphic Design VA** (`canva-design-va`). Parts 1–3 are free; parts 4–15 come from the server for Pro members only. They include a fictional client example ("Kape at Kwento", clearly labelled as made up) and an original 9-scene video script with storyboard notes.

**Gap:** the other 33 niches have not been rewritten into the 15-part format yet. They keep their existing lessons, starter kits and templates. This is listed in `docs/QA-REPORT.md`.

## Honesty rules the content follows

- Every client, business and result in examples is fictional and labelled as such.
- No testimonials, employment history or earnings claims.
- Lessons are original text. The Video Classroom narrates that text on the device; it does not embed third-party videos.
