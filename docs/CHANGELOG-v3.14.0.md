# v3.14.0: GCash-only payments, per-payment refunds, launch readiness

13 December 2026. **Live since 13 December 2026** (database updated first; payments stay closed until
an admin and a support email are added). Full audit, reasons and owner steps: `docs/AUDIT-v3.14.md`.

## Payments: GCash QR only
- PayMongo removed: checkout and webhook endpoints, their routes in the Cloudflare worker, the
  PayMongo library, and its database functions. Leftover `PAYMONGO_*` keys do nothing except a
  warning in /setup-check. Earlier PayMongo payment records are kept and shown to their owner as
  "Earlier card and e-wallet payments".
- Payments open only when accounts, the QR image, an admin and a support email
  (`VITE_SUPPORT_EMAIL`) are all in place. Until then every pay button says "Payments open soon".
- GCash panel rewritten for first-time payers: one QR with "Save QR image", a name check
  (`ER**D F.`), five short steps, and how to find the Ref. No. again in GCash history. The GCash
  number is no longer printed. No screenshots needed. The QR image and recipient are unchanged.
- Ref. No.: exactly 13 digits, spaces and dashes removed, the same rule on the page, the server and
  in the database. Number keyboard and a live "N of 13 numbers" counter.
- The database also refuses more than 10 submissions a day per member (3 waiting was already the
  limit).

## Admin (/admin)
- Tabs: Waiting, Approved, Not approved, Refunded, All. Search by Ref. No. or email.
- Approve only after ticking "I found Ref. No. …" and "I received exactly ₱…".
- An admin cannot approve their own payment (refused by the database too).
- Record a refund (full or partial) after sending the money back by GCash. Pressing twice records it
  once.
- Each payment shows its Pro days and dates.

## Membership days
- New ledger: each approved payment gives its own days, chained after the current end date.
  A refund removes only that payment's days; other payments' days stay.
- Members who already had Pro keep the same end date. Days added by hand in SQL are kept too.

## Prices and plan wording
- Every screen shows the server's prices (`/api/billing-plans`), so changing
  `BILLING_PRO_MONTHLY_PHP` / `BILLING_PRO_ANNUAL_PHP` changes them everywhere.
- "Most chosen" removed. The yearly card shows how much it saves.
- The comparison table says the full 15-part guide is for Graphic Design VA only, and that lesson
  progress sync is free with an account.
- Plans page answers: what Free gives, what Pro opens, how long Pro lasts and renewal (no automatic
  charge), how to pay, when Pro switches on, when days end, and refunds.

## My account
- If the membership check fails, it says so with "Check again" instead of showing Free.
- While a payment is waiting it re-checks every 30 seconds and when you return to the tab. On
  approval: a notice, and Pro unlocks across the site without reloading.
- Payment history has a "Check again" button and shows the support email.

## Pages
- Refunds: how to ask (email, Ref. No., what went wrong), how refunds are sent, what they do to
  access. Privacy and Terms: GCash only, contact from the support email. Not reviewed by a lawyer.
- Home "Start here": seven steps from "what a VA does" to a practice client interview.
- Academy: progress saved on the device is merged with the account's progress on sign-in instead of
  being replaced. Membership card corrected ("2 practice scenarios") and owner setup text removed.

## Security and system check
- Cloudflare: the visitor IP used for rate limits now comes from Cloudflare and can't be faked.
- /setup-check checks the GCash QR, the payment tables, an admin, the support email, and warns about
  PayMongo keys. GCash is the only payment mode.

## Database (`supabase/schema.sql`, run once in the SQL Editor, safe to run again)
- Adds `membership_grants`, `membership_refunds`, `manual_payments.refunded_php` and the `refunded`
  status; new refund, recompute and adopt functions; updated submit, review and list functions.
- Drops the three PayMongo functions. Deletes no data.

## Tests
- `npm run verify`: 37 test files, 546 tests passed (was 532). New: `tests/site-info.test.ts`;
  rewritten: `qr-payments`, `qr-pay-ui`, `setup-check`; extended: `billing-sql` (ledger and refunds on
  a real Postgres engine), `cloudflare-worker`, `payment-endpoints`. Removed: `paymongo-webhook`.
