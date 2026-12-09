# InterviewMate AI v3.9: what changed and why

v3.9 refines the approved deluxe design. It does not start over. Every working feature from v3.8 is kept.
Each change below says **what** changed and **why** (with the Taglish reason the owner gave where it applies).

Before and after screenshots: `docs/previews/v3.9/`.

---

## 1. Readability: every word must be easy to read

| What changed | Why |
|---|---|
| Small grey labels in capital letters with wide letter spacing ("eyebrows", kickers, tags) were removed or turned into normal sentence-case text, on the home page and inside the Academy, tools, plans and account screens (about 60 labels) | Spaced-out capitals are the hardest text to read on a phone, and they are one of the clearest signs of a template site. "Di na mabasa ung words." |
| The smallest text was raised. Apart from the small "AI" mark in the logo, no text is below 11px now, and most helper text is 12 to 14px | Phone screens at 390px wide made 9 to 10px labels unreadable |
| Faint text colours were darkened to at least 4.5:1 contrast (WCAG AA), checked by axe and by a pixel test on screenshots | Pale lavender on white looked elegant but was hard to read in daylight |
| Gradient-filled heading words were replaced by one solid accent colour. Only the hero headline keeps its italic signature word | Gradient text loses contrast at the light end, and one signature is stronger than six |
| Every input now shows a clear focus outline; disabled buttons look disabled by colour and cursor, not only by being see-through | Keyboard users and new users need to see where they are and what they can press |
| Meter bars and progress bars animate with `transform` instead of `width` | Smoother on cheap phones (no layout work every frame) |

## 2. Newbie clarity: a child should understand the page

| What changed | Why |
|---|---|
| New section near the top: **"New here? First, what is a virtual assistant (VA)?"** with plain words and a short Tagalog line under each idea | A first-time visitor did not know what a VA is, so the rest of the page meant nothing. "Kung Ikaw newbie at walang alam naiintindihan ko ba." |
| New tool #16, **First Client Roadmap**: 10 plain steps from "choose one service" to "start the first task", each with a ready script and a "done when" check | The owner asked for a guide good enough that "kahit Bata… makakakuha ng potential client". The roadmap never invents experience: practice work is always labelled practice |
| Plan pages and the comparison table now list the roadmap and the interview simulator as free | They are the most useful things for a beginner, so they must not look locked |

## 3. Live coach showcase (home page) and the scroll cue

| What changed | Why |
|---|---|
| The live coach showcase was rebuilt as a call window with clear steps that stack on phones instead of overlapping | On the phone screenshot the steps sat on top of each other |
| A small **side scroll indicator** (ScrollRail) shows how far down the page you are, plus a gentle "scroll" cue at the bottom of the first screen | "Pag phone… baka mag taka Sila Hanggang dito lng ba website." People now see there is more below. On phones the rail is 22px and sits on the very edge, so it never covers words |
| Tagalog help pills: "Ibig sabihin (meaning)" and "Say this in simple English" | Shows in one look that the coach helps people who are not confident in English |

## 4. Interview: the strongest feature

| What changed | Why |
|---|---|
| **Interview simulator** in the demo: an interviewer ("Jordan") asks each question out loud with the phone's own voice, the question appears word by word like captions, then you answer by voice or typing | The old demo "prang ndi Naman live interview". It now feels like a real call |
| After each answer: seconds, words, words per minute, filler words and a plain "N things to improve" list | So people can practise until they sound calm, not just read scripts |
| **Question helper with Tagalog**: for any question it shows what the interviewer really means in Tagalog, the question type, and **three short lines in simple English** (24 words or fewer each) built from the user's own profile | "Matutulungan Sila sa live kahit di marunong mag English makakasagot Sila." It works offline, with no AI cost, and never invents experience: empty profile fields stay as blanks to fill |
| **Teleprompter** mode shows the three lines big, one at a time | Easier to read during a real call |
| **Rescue phrases** (polite ways to ask for a repeat, buy time or ask for clarification) | The most common panic moment is not understanding the question |
| **Who is speaking? (call audio link)**: on a laptop, share the Zoom, Meet or Teams tab (or Zoom app system audio on Windows). The coach compares the call audio with your microphone: call audio loud means the interviewer is talking; only your mic loud means you are talking | "Dpat ma dedetect ung nagsasalita sa zoom." This is channel detection, not voice recognition. It is honest about that in the app and in `docs/SPEAKER-DIARIZATION.md`, and audio is never recorded or sent |

### Interview bugs fixed

- The teleprompter grabbed focus and stopped speech every time the page re-rendered. It now keeps focus only once.
- In the simulator, an old timer could jump the call back to a previous question after you pressed Next quickly. Every question now has its own token, and old timers are ignored.
- If the phone's voice engine fails, the question still appears on a timer instead of freezing.
- The question decoder misread some questions ("Tell me about a mistake", customer delays, "check your work", missing details). Fixed, with a 10-question test table.
- Spoken lines read "I'm a E-commerce…" and "Junior E-commerce…". They now say "I'm an e-commerce virtual assistant" and drop job-level words.

## 5. Sign-up and payment: ready to test on Netlify

| What changed | Why |
|---|---|
| New **Owner setup check** at `/?setup-check` (also inside the account window while setup is incomplete) | "Pag nilagay ko sa Netlify, matetest ko kung gumagana." One press tells the owner exactly what is missing or wrong |
| It checks: all five Supabase settings; matching URLs and public keys; the public key and secret key not swapped; Supabase reachable and email sign-up switched on; both SQL files run; PayMongo test or live key; a webhook pointing to **this exact site address**, enabled, with `checkout_session.payment.paid`; the webhook secret matching that webhook; no secret in any `VITE_` variable | These are the mistakes that most often make sign-up or payment fail silently |
| It never returns a key, a secret or part of one. A test checks this | Keys must never reach the browser |
| New simple Taglish guide: `docs/NETLIFY-TEST-GUIDE.md` | Step-by-step from a phone, including what each check result means |

The payment rules from v3.8 stay: Pro switches on only after PayMongo's **signed** webhook, with amount, currency, plan and test/live mode checked, and each event processed once. Visiting the success page alone never unlocks Pro.

## 6. Design quality (skills from the video)

The owner shared a video of seven Claude skills. The official repositories were found and read; nothing was installed into the build, and no downloaded code runs in the site.

| Skill (official source) | How it was used |
|---|---|
| Impeccable (github.com/pbakaus/impeccable) | Its "craft floor" and audit rules: no eyebrow labels, no gradient text, no one-sided border bars, no glow decoration, no emoji icons; one signature moment per page; refine, don't replace |
| Hallmark (github.com/Nutlope/hallmark) | Its `sloplint` checker was run on the landing and app CSS, and every rule it flagged was fixed at the source rule (not hidden by overrides). Its "never invent metrics" rule matches the site's honesty rules |
| Ponytail (github.com/DietrichGebert/ponytail) | Smallest complete change; deleting beats adding; never cut validation, security or accessibility. Old override blocks were deleted instead of adding more |
| Matt Pocock skills (github.com/mattpocock/skills) | Test-driven style: tests at public seams with literal expected values. 40 new tests (decoder, simple lines, speaker detection, answer review, setup check) |
| Cloudflare security-audit (github.com/cloudflare/security-audit-skill) | Guidance-mode review of every Netlify function. No confirmed vulnerability. One hardening note (below) |
| Anatomy (github.com/wheresryan22/anatomy) | Read, not used. It builds large isometric machine figures (40 to 80 parts, an hour or more each). A second big illustration would compete with the hero and the live coach showcase, which breaks Impeccable's one-signature rule |
| ECC (github.com/affaan-m/ECC) | Not used. It is a very large general harness pack that overlaps the skills above, and its own README warns about fake mirrors |

### Security review notes

- PayMongo webhook: HMAC over the raw body, timing-safe compare, 5-minute window, live/test match, amount, currency and plan checks, idempotent by event ID. Confirmed good.
- Checkout uses the verified signed-in user, never a user ID sent by the browser. Confirmed good.
- Pro lessons and paid AI are checked on the server. Database tables are read-only to members; payment functions run only with the service role. Confirmed good.
- Hardening note (not a confirmed bug): the job-page reader checks that a host resolves to a public address and then fetches it. A hostile DNS server could answer differently the second time. Ports are limited to 80 and 443, so the internal services on Netlify are not reachable that way. Pinning the checked address during the fetch would close it fully.

## 7. Not tested here (needs a real device or real accounts)

- Real phones and tablets (tested with Chromium phone and tablet emulation at 390, 768 and 1440 pixels wide).
- Microphone, speech recognition and the interviewer voice on a real phone.
- Sharing a real Zoom, Meet or Teams call for speaker detection.
- Live Supabase sign-up emails and PayMongo test payments (the setup check and its tests use stand-in responses).
- A Netlify build of this exact version.
