# InterviewMate AI design system (v3.5)

## Identity
- **Signature:** a luminous 3D InterviewMate orb with violet/cyan glass, coral light, and orbit rings. It represents a learning studio, not only an interview assistant.
- **Mood:** premium, energetic, modern, and practical. Dark editorial hero sections pair with bright, readable learning surfaces.
- **Brand promise:** Learn. Build. Get hired. The interface must explain the next action rather than overwhelm a beginner.

## Palette
| Token | Value | Use |
|---|---|---|
| `--bg` | #F3F5FF | Cool light page background |
| `--card` | #FFFFFF | Readable learning surfaces |
| `--ink` | #151A35 | Main text |
| `--ink-2` | #56607E | Secondary text |
| `--gold` | #D7A94C | Premium membership accent |
| `--dark` | #11152D | Midnight hero and primary dark surfaces |
| Ultraviolet | #715CFF | Primary brand accent and active controls |
| Electric cyan | #42D8E8 | Learning progress, orbit highlights, focus |
| Coral | #E56D9F | Human/creative accent |

## Type
- Display: **Space Grotesk** with tight tracking.
- Body: **DM Sans**, with Manrope as a fallback.
- Large headline accent words use a cyan → violet → coral gradient.
- Body copy must remain readable on light surfaces; do not use low-contrast text over gradients.

## 3D orb and animation
- Pure CSS 3D (`perspective` + `preserve-3d`): no WebGL or animation dependency.
- The home hero uses orbit rings, glass reflections, and floating workflow cards.
- The Original Classroom uses an animated lesson core and progress timeline.
- All decorative animation must respect the app's `full`, `lite`, and `reduced` motion preferences and `prefers-reduced-motion`.
- Never let decorative motion compete with the answer or lesson content.

## Responsive rules
- Desktop: wide 2-column hero, 4-column roadmap, 3-column niche cards, and full-width studio panels.
- Tablet: collapse hero proportions, keep two-column feature grids, and maintain readable course cards.
- Mobile: one-column hero, stacked CTA buttons, two-column niche and milestone cards, horizontally wrapping classroom path selectors, and full-width form controls.
- No horizontal page overflow. Touch targets should be comfortably tappable. Keep content and primary actions visible without forcing a narrow desktop preview.

## Live workspace priorities
1. The suggested answer remains the largest element on screen.
2. Session bar: timer, mic state, listening state, connection, Pause and Stop.
3. Speech-activity waveform reacts to recognised speech, not raw volume; the Web Speech API exposes no levels, and a second mic stream can conflict with recognition on Android.
4. Detected question with confidence meter and confirm/dismiss.
5. Secondary tools (turn toggle, manual entry, transcript, settings) sit below the answer.

## Answer card
- Quick word-by-word reveal, no more than 0.5 seconds total and off in reduced mode.
- Underlined phrases are only those that passed resume verification.
- Actions: Copy, Regenerate, Shorter, and Simpler. Each sends a style to `/api/copilot-suggest`, and source-verification rules still apply.

## VA Academy
- The academy is a beginner-friendly editorial learning system with searchable paths, lesson sections, exercises, templates, and quizzes.
- The Original Classroom is an animated scene-based visual lesson player with optional browser text-to-speech narration. It is not represented as a pre-recorded human video.
- Learning progress stores only lesson-completion booleans locally and can sync to the signed-in user's Supabase account after configuration. Resumes, transcripts, and private profile data are not part of progress sync.

## Account and billing surfaces
- Registration and sign-in use Supabase Auth; never store passwords in app state beyond form submission or expose the service-role key.
- Membership prices are server-validated. Client-provided prices are never trusted.
- PayMongo secret keys remain server-side. The signed webhook is the source of truth for paid access; a success redirect never unlocks Pro.
- QR Ph is the default channel. Additional channels appear only when enabled on the merchant account.
