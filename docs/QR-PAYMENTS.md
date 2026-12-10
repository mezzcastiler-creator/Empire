# Pay by QR (v3.13)

Members pay your own GCash, Maya or bank QR code directly. No payment provider sits in between, so
there are no provider fees and no PayMongo keys to set up. The cost is a manual step: **you** check
each payment in your own app and approve it. Pro switches on only when you approve.

**QR payments open only when both are true:** at least one QR image is set, and at least one admin
account exists. Until then members see "Pro checkout opens soon", so nobody can pay when no one can
approve. After you add an admin, payments open within about 30 seconds, without a new deploy.

PayMongo code is still in the project and stays off. If you add the PayMongo keys later, the account
window uses PayMongo checkout again and the QR panel is hidden.

## How it works

**Member**

1. Opens *Account → Membership* and taps *Get 30 days* or *Get 365 days* (they must be signed in).
2. Sees your QR, the exact amount, and a *Save QR image* button. On a phone they save the image, then
   in GCash or Maya choose *Upload* (or the gallery icon) in the QR scanner.
3. Pays, then types the reference number from their receipt and taps *I've paid, send my reference*.
4. Sees "Waiting for review" under *Profile & payments*. Nothing is unlocked yet.

**You (site owner)**

1. Open **/admin** while signed in with your admin account (or tap *Review QR payments* in your
   account window).
2. For each payment under *Waiting*, open your GCash, Maya or bank app and find a received payment
   with **the same reference number and the same amount**.
3. Found it: tap *Approve*, then *Tap again to approve*. Pro turns on right away: 30 days for the
   monthly plan, 365 for the annual plan. If the member still has Pro days left, the new days are added
   to the end.
4. Not found, or the amount is wrong: tap *Reject*, optionally write a short reason (the member sees
   it), then *Reject this payment*.

## What the system checks for you

- The amount always comes from the server's price list (`BILLING_PRO_MONTHLY_PHP` /
  `BILLING_PRO_ANNUAL_PHP`, default ₱399 / ₱3,990). A member cannot send a lower amount.
- A reference number can be sent only once per method. A second try gets "already sent".
- Spaces and dashes are removed and letters are capitalised, so `1012 345-678901` and
  `1012345678901` count as the same reference.
- A member can have at most 3 payments waiting at the same time.
- Members can read only their own payments. Only admin accounts can list or review payments; the
  database checks this itself, not only the website.
- An approved or rejected payment cannot be reviewed a second time.

What it **cannot** check: whether the money really arrived. Anyone can type a made-up reference
number. That is why every payment waits for you, and why you must find it in your own app before you
approve.

## 1. Add your QR images

1. In GCash, Maya or your bank app, open *Receive money* / *My QR* and save the QR image. Use the QR
   where the payer types the amount.
2. Crop it to the QR (and your account name if you want it shown). PNG or JPG, at least 600 × 600 px.
   The image may show your name and part of your number; that is what every payer sees anyway.
3. Put the files in `public/pay/`, for example `public/pay/gcash.png`, `public/pay/maya.png`,
   `public/pay/bank.png`.
4. In `shared/manual-pay.ts`, set each method's `image`:

   ```ts
   { id: "gcash", label: "GCash", image: "/pay/gcash.png", referenceHint: "…" },
   { id: "maya", label: "Maya", image: "/pay/maya.png", referenceHint: "…" },
   { id: "bank", label: "Bank (InstaPay QR)", image: "", referenceHint: "…" }, // empty = hidden
   ```

   A method with an empty `image` is hidden from members and refused by the server.
   Optional: `accountName` (the name as GCash shows it to a payer, e.g. `"ER**D F."`) and
   `accountNumber` (e.g. `"09171234567"`) show under the QR, with a Copy button for the number.
   The number is then visible to anyone who opens the pay panel and in the site's code.
5. Deploy.

## 2. Make your account an admin

1. Sign up on the site with your own email (skip if you already have an account).
2. In Supabase, open **SQL Editor** and run, with your sign-up email:

   ```sql
   insert into public.site_admins (user_id)
   select id from auth.users where email = 'your-sign-up-email@example.com'
   on conflict do nothing;
   ```

3. Check it worked:

   ```sql
   select u.email from public.site_admins a join auth.users u on u.id = a.user_id;
   ```

To remove an admin: `delete from public.site_admins where user_id = (select id from auth.users where email = '…');`

The website has no button to make someone an admin, on purpose: it can only be done in Supabase.

## 3. Check before you share the site

Open **/setup-check** and run the check. Under *Payments* you should see:

- *QR payments are on: GCash, …*
- *An admin can approve payments*
- Summary: *Payments are ready (pay by QR, approved by you at /admin)*

Then do one real test from a second account: pay the real price to your own QR, send the reference,
approve it at /admin, and check that the second account now shows Pro.

## Refunds

There is no refund button. If you agree to a refund:

1. Send the money back yourself from your GCash, Maya or bank app.
2. End the member's Pro access in Supabase **SQL Editor** (use the member's email):

   ```sql
   update public.subscriptions
   set status = 'inactive', current_period_end = now(), updated_at = now()
   where user_id = (select id from auth.users where email = 'member@example.com');
   ```

   For a partial refund, leave their access as it is (that is what the Refunds page promises).

## Where things are

| Part | File |
| --- | --- |
| QR methods and images | `shared/manual-pay.ts`, `public/pay/` |
| Member endpoint (`/api/manual-payment`) | `netlify/functions/manual-payment.mts` |
| Owner endpoint (`/api/admin-payments`) | `netlify/functions/admin-payments.mts` |
| Tables and functions | `supabase/schema.sql`, section 5 |
| Member pay panel | `src/components/QrPay.tsx` |
| Owner review page (`/admin`) | `src/components/AdminPayments.tsx` |
| Tests | `tests/qr-payments.test.ts`, `tests/qr-pay-ui.test.ts`, `tests/billing-sql.test.ts` |
