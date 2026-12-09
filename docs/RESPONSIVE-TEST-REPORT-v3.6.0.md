# Responsive layout smoke test — v3.6.0

Date: 2026-12-09

## Method

The project's actual `src/styles.css` and `src/premium.css` were loaded into a Chromium headless page with representative markup for the mobile navigation, Start Here card, starter kit, lesson workspace, membership cards, and live-interview guidance. A separate account-modal harness used the actual account-modal CSS classes.

This is a CSS/layout smoke test. It is **not** a full React/Vite app test, a real device test, or a live Netlify test because the project dependencies could not be installed in the current environment.

## Main layout widths

| Viewport | Document width | Horizontal overflow | Navigation state |
|---:|---:|---|---|
| 1440 px | 1440 px | No | Desktop navigation |
| 768 px | 768 px | No | Tablet uses desktop navigation |
| 390 px | 390 px | No | Plans + Sign in + menu |
| 320 px | 320 px | No | Plans + Sign in + menu |

## Membership modal widths

| Viewport | Modal width | Plan columns | Horizontal overflow |
|---:|---:|---|---|
| 1440 px | 980 px | 3 | No |
| 768 px | 732 px | 2, third plan spans row | No |
| 390 px | 370 px | 1 | No |
| 320 px | 300 px | 1 | No |

## Visual files

- `previews/desktop-layout-review.png`
- `previews/tablet-layout-review.png`
- `previews/mobile-layout-review.png`
- `previews/mobile-menu-review.png`
- `previews/mobile-320px-review.png`
- `previews/mobile-membership-review.png`
- `previews/tablet-membership-review.png`

## Still required

Open the actual deployed app and repeat the checks on physical Android Chrome, iPhone Safari, and a tablet. Verify the React navigation state, modal interactions, microphone permission, speech recognition, login, and payment flows. Static CSS checks cannot prove those behaviours.
