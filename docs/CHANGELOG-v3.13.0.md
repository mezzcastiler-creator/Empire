# v3.13.0: pay by QR

Released 10 December 2026. The owner decided to take payments with their own GCash, Maya and bank QR
codes instead of PayMongo. How to switch it on and how to review payments: `docs/QR-PAYMENTS.md`.

## What members see
- In *Account → Membership*, *Get 30 days* / *Get 365 days* open a pay-by-QR panel when PayMongo is
  off and the owner has added at least one QR image.
- The panel shows the owner's QR, the exact amount, a *Save QR image* button with a tip for paying
  from the same phone, and a box for the reference number from the receipt.
- After sending, the member sees "Reference sent. We'll check it." Nothing claims Pro is on.
- *Profile & payments* lists their QR payments with "Waiting for review", "Approved, Pro is on" or
  "Not approved" plus the owner's reason. The Membership tab shows a note while a payment waits.

## What the owner sees
- New page **/admin** (owner accounts only): Waiting / Approved / Not approved / All, with amount,
  reference (with a Copy button), method, plan, member email and time.
- *Approve* needs two taps. *Reject* takes an optional reason the member sees.
- Owners see a *Review QR payments* link at the top of their account window.
- `/setup-check` reports QR methods, the QR tables and whether an admin exists. With QR ready and no
  PayMongo keys, PayMongo shows as "off (optional)" instead of missing.

## Server and database
- Tables `site_admins` and `manual_payments`, and four database functions (submit, review, list,
  is-admin), all callable only by the server. Members can read only their own payments.
- `POST /api/manual-payment`: the amount comes from the server's price list; duplicate references,
  more than 3 waiting payments and malformed references are refused.
- `GET /api/manual-payment`: the member's own payments, read with their own sign-in.
- `GET/POST /api/admin-payments`: list and review, owner accounts only. The database checks the
  owner list again.
- Approval writes the same `subscriptions` row PayMongo used, so every existing Pro lock works
  unchanged. Days stack on top of any days left.
- PayMongo code is kept and stays off until its keys are added; then PayMongo checkout is used again.

## Wording
- Landing, FAQ, Plans, Academy membership note, Privacy, Terms and Refunds now describe paying by QR.
  The Privacy page says what the owner's app shows them about a payer, and what the site keeps.
- `robots.txt` asks search engines not to index `/admin`.

## Tests
- `tests/qr-payments.test.ts` (endpoints), `tests/qr-pay-ui.test.ts` (panel and /admin rendered with
  React), new cases in `tests/billing-sql.test.ts` (database rules on PGlite) and
  `tests/setup-check.test.ts`, and the `/admin` route in `tests/routes.test.ts`.

## GCash switched on
- The owner's GCash QR (`public/pay/gcash.png`, cropped from their app's *My QR*, checked to read the
  same as the original at 200 px and up) and GCash number, shown under the QR with a Copy button.
- Maya and bank stay off.

## Safety: QR opens only with an admin
- `/api/billing-plans` reports QR as ready, and `/api/manual-payment` accepts references, only when at
  least one admin exists. Adding the admin opens payments within about 30 seconds.

## Still needed from the owner
- Their account added to `site_admins` (`docs/QR-PAYMENTS.md`). Until then members keep seeing
  "Pro checkout opens soon" and nothing can be bought.
