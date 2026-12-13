# Pay by GCash QR (v3.14)

GCash is the only way to pay. Members pay your own GCash QR directly, in the GCash app. No payment
provider sits in between, so there are no provider fees and no keys to set up. The cost is a manual
step: **you** find each payment in your own GCash app and approve it. Pro switches on only when you
approve.

PayMongo was removed in v3.14. Its checkout, webhook and database functions are gone, so old
`PAYMONGO_*` settings do nothing. `/setup-check` warns if any are still saved: delete them.

**GCash payments open only when all four are true:**

1. Accounts work (the Supabase settings are in place and `supabase/schema.sql` has been run).
2. The GCash QR is set (`shared/manual-pay.ts`, `public/pay/gcash.png`).
3. At least one admin account exists (section 2).
4. `VITE_SUPPORT_EMAIL` is set to a real inbox you check (section 3).

Until then members see "Pro payments open soon. Please don't send money yet." After the last one is
done, payments open within about 30 seconds (the admin check is cached briefly), without a new
deploy, except `VITE_SUPPORT_EMAIL`, which needs a redeploy.

## How it works

**Member**

1. Opens *Account → Membership* and taps *Get 30 days* or *Get 365 days* (they must be signed in).
2. Sees your GCash QR, the exact amount, the name GCash will show (`ER**D F.`) and five numbered
   steps. On a phone they tap *Save QR image*, open GCash, tap *QR*, choose *Upload QR* and pick it.
3. Checks that GCash shows `ER**D F.`, pays the exact amount, then types the 13-digit **Ref. No.**
   from the GCash receipt and taps *I paid ₱…, send my Ref. No.* No screenshot is needed.
4. Sees "Waiting for our check" under *Profile & payments*. Nothing is unlocked yet.
5. While a payment waits, the account window checks again every 30 seconds and whenever the member
   comes back to the tab. When you approve, it says "Your GCash payment … was approved. Pro is on"
   and the rest of the site unlocks without a reload. There is also a *Check again* button.

**You (site owner)**

1. Open **/admin** while signed in with your admin account (or tap *Review GCash payments* in your
   account window).
2. For each payment under *Waiting*, open your GCash app, go to your transaction history and find a
   received payment with **the same Ref. No. and the same amount**. Use *Copy* and the search box
   (Ref. No. or member email) to help.
3. Found it: tap *Approve…*, tick *I found Ref. No. … in my GCash* and *I received exactly ₱…*, then
   *Approve and add 30 days* (or 365). Pro turns on right away. If the member still has Pro days
   left, the new days are added after them.
4. Not found, or the amount is wrong: tap *Reject…*, optionally write a short reason (the member sees
   it), then *Reject this payment*. If you are not sure yet, leave it waiting and check later.

You can't approve a payment sent from your own account. To test, use a second account.

## What the system checks for you

- The amount always comes from the server's price list (`BILLING_PRO_MONTHLY_PHP` /
  `BILLING_PRO_ANNUAL_PHP`, default ₱399 / ₱3,990). A member cannot send a lower amount. Every
  screen (landing page, plans page, terms, account window) shows these same server prices.
- The Ref. No. must be exactly 13 digits. Spaces and dashes are removed first, so
  `1012 345-678901` and `1012345678901` are the same Ref. No. The page, the server and the database
  all check the same rule.
- A Ref. No. can be sent only once. A second try gets "already sent".
- A member can have at most 3 payments waiting at once, and send at most 10 in a day. The database
  enforces both, so they hold on every server.
- Members can read only their own payments. Only admin accounts can list, review or refund payments;
  the database checks this itself, not only the website. Browsers cannot call any payment function.
- An approved or rejected payment cannot be reviewed a second time.

What it **cannot** check: whether the money really arrived. Anyone can type a made-up Ref. No. That
is why every payment waits for you, and why you must find it in your own GCash before you approve.

**Before launch, check the Ref. No. format with one real payment.** The 13-digit rule comes from how
GCash receipts are commonly shown (for example `1001 543 610110`). GCash does not publish an official
format. Pay ₱1 to your own QR from another GCash account and count the digits of the Ref. No. on both
receipts. If it is not 13 digits, stop and change `REFERENCE_DIGITS` and `isValidReference` in
`shared/manual-pay.ts` **and** the `^[0-9]{13}$` check in `supabase/schema.sql` together, then run the
tests.

**Pay from GCash only.** The QR is an InstaPay QR, so some bank apps can read it too. Members are told
to pay from the GCash app, so the receipt has the GCash Ref. No. you can find. If someone pays from a
bank app anyway, look the payment up by amount and time, and ask the member by email if unsure.

## 1. The GCash QR

The QR is already set: `public/pay/gcash.png`, recipient shown by GCash as `ER**D F.`. It was decoded
and checked in v3.14 (a GCash person-to-person QR where the payer types the amount).

Do not replace the image or change the name without deciding to. If you ever do:

1. In GCash, open your QR (*Receive* / *My QR*) and save it. Use the QR where the payer types the
   amount.
2. Crop it to the QR. PNG, at least 600 × 600 px.
3. Replace `public/pay/gcash.png`, and set `accountName` in `shared/manual-pay.ts` to the name exactly
   as GCash shows it to a payer.
4. Deploy, then pay ₱1 to it from another GCash account to check the name.

No mobile number is shown anywhere. Members pay the QR only.

## 2. Make your account an admin

The website has no button to make someone an admin, on purpose: it can only be done in Supabase.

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

## 3. Set the support email

Members must have a real way to ask for help or a refund before they pay. Set `VITE_SUPPORT_EMAIL`
to an inbox you check:

- **Cloudflare:** in `wrangler.jsonc`, under `vars`, add `"VITE_SUPPORT_EMAIL": "you@yourdomain"`,
  then build and deploy (it is read at build time for the pages and at run time by the server).
- **Netlify:** Site configuration → Environment variables, then *Clear cache and deploy site*.

It is shown on the pay panel, the plans page and the Privacy, Terms and Refunds pages.

## 4. Check before you share the site

Run `supabase/schema.sql` again in Supabase (SQL Editor). It is safe to run more than once and keeps
every member, membership and payment.

Open **/setup-check** and run the check. Under *Payments (GCash QR only)* you should see:

- *Your GCash QR is set*
- *An admin can approve payments*
- *Members can email you*
- Summary: *GCash payments are open (you approve each one at /admin)*

Then, **only if you decide to**, do one real test from a second account: pay ₱399 to your own QR,
send the Ref. No., approve it at /admin, and check that the second account shows Pro. You can then
record a refund for it (section 5) to check that too.

## 5. Refunds

Each approved payment gives its own Pro days (the "ledger"). A refund removes only that payment's
days; days from the member's other payments stay. Example: a member with 20 days left pays for 30
more (50 days). You refund the 30-day payment in full: they are back to exactly the 20 days.

1. Agree the refund with the member by email.
2. Send the money back yourself from your GCash app.
3. In **/admin**, open the *Approved* list, find the payment (search by Ref. No. or email) and tap
   *Record a refund…*.
4. **Full refund:** leave the amount as it is. All of that payment's days are removed.
   **Partial refund:** type the amount you sent back. Days to remove starts at 0, which matches the
   Refunds page ("A partial refund leaves your access as it is"). Change it only if you have told the
   member.
5. Optional note (the member can see it), then *Record ₱… refund*.

The same refund is never recorded twice, even after a double tap or a retry. A payment can be
partly refunded more than once, but never for more than was paid.

**Owner decisions still open** (the site does not decide these for you): whether there is a time
limit for asking for a refund, and whether a partial refund ever removes days. The Refunds page sets
no time limit and says a partial refund leaves access as it is. Change that page first if your rule
is different.

**Payments approved before v3.14** were counted into one "legacy" block of days when you ran the
v3.14 schema, so they can't be refunded one by one at /admin (it says so). For those, send the money
back and remove days by hand:

```sql
-- How many days to take away, and from whom:
update public.membership_grants
set days_removed = least(days_bought, days_removed + 30), updated_at = now()
where user_id = (select id from auth.users where email = 'member@example.com')
  and source = 'legacy' and status = 'active';
select public.interviewmate_recompute_membership((select id from auth.users where email = 'member@example.com'));
```

**Don't edit `public.subscriptions` by hand.** Membership is worked out from the grants. If you ever
do (for example to give someone extra days), those extra days are kept as a legacy grant the next
time that member is approved or refunded, so nothing is lost, but use the ledger when you can.

## Where things are

| Part | File |
| --- | --- |
| GCash QR, name, Ref. No. rule | `shared/manual-pay.ts`, `public/pay/gcash.png` |
| When payments open | `netlify/lib/payments.ts`, `netlify/lib/support.ts` |
| Prices and payment state (`/api/billing-plans`) | `netlify/functions/billing-plans.mts`, `netlify/lib/plans.ts` |
| Member endpoint (`/api/manual-payment`) | `netlify/functions/manual-payment.mts` |
| Owner endpoint (`/api/admin-payments`) | `netlify/functions/admin-payments.mts` |
| Tables, ledger and functions | `supabase/schema.sql`, sections 5 and 6 |
| Member pay panel | `src/components/QrPay.tsx` |
| Owner review page (`/admin`) | `src/components/AdminPayments.tsx` |
| Server prices in the browser | `src/lib/siteInfo.ts` |
| Tests | `tests/qr-payments.test.ts`, `tests/qr-pay-ui.test.ts`, `tests/billing-sql.test.ts`, `tests/site-info.test.ts` |
