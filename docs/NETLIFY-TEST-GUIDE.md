# Paano i-test ang Sign-up at Payment sa Netlify (v3.10)

> **Outdated since v3.14 (December 2026): PayMongo was removed.** Payments are now by the owner's GCash QR only, approved at /admin. Ignore every PayMongo, webhook, QR Ph, Maya or card step below. Current steps: `docs/QR-PAYMENTS.md` (payments) and `docs/AUDIT-v3.14.md` (launch checklist). The Supabase and Gemini steps here still apply.

Simpleng gabay ito para sa may-ari ng site. Puwede mo itong sundan mula sa phone.
Kung may hindi gumana, kopyahin ang unang pulang error at ipadala.

> **Huwag kailanman i-paste ang keys o password sa website, sa chat, o sa public na GitHub.**
> Sa Netlify lang ilalagay ang mga susi: **Site configuration → Environment variables**.

---

## Bago ang lahat: dapat galing sa Git ang deploy

Gumagana lang ang sign-up, payment at Pro kung tumatakbo ang **Netlify Functions**.

| Paraan ng deploy | Gagana ba ang sign-up at payment? |
|---|---|
| GitHub repo na naka-connect sa Netlify (o `netlify deploy --build`) | **Oo** |
| Netlify Drop (drag-and-drop ng `dist`) | **Hindi.** Demo lang ito ng itsura |

### Paano i-connect ang GitHub (puwede sa phone)
1. Sa Netlify: **Add new project → Import an existing project → GitHub**.
2. Piliin ang repo na **Empire**.
3. Sa **Branch to deploy**, piliin ang `claude/bold-planck-36uecy` (nandito ang v3.10).
   Bagong site ito, kaya hindi nito gagalawin ang live site mo.
4. Hayaan ang settings na galing sa `netlify.toml` (build `npm run build`, publish `dist`, functions `netlify/functions`).
5. Pindutin ang **Deploy**, tapos ituloy sa Hakbang 1 sa ibaba.

Iba pang paraan mula sa phone: `docs/PHONE-DEPLOYMENT.md`.

---

## Hakbang 1. Supabase (para sa pag-register at pag-login)

1. Gumawa ng project sa supabase.com (libre).
2. **SQL Editor**: patakbuhin ang dalawang file na ito, sunod-sunod:
   1. `supabase/schema.sql`
3. **Authentication → Sign In / Providers**: dapat naka-ON ang **Email** at ang "Allow new users to sign up".
4. **Authentication → URL Configuration**:
   - Site URL: ang address ng Netlify site mo, halimbawa `https://your-site.netlify.app`
   - Redirect URLs: idagdag ang `https://your-site.netlify.app/**`
     at kung preview, `https://v3-9-preview--your-site.netlify.app/**`
5. **Project Settings → API**: kopyahin ang tatlo:
   - Project URL
   - `anon` key (o `sb_publishable_…`): public ito
   - `service_role` key (o `sb_secret_…`): **lihim ito**

## Hakbang 2. PayMongo (para sa bayad)

1. Sa PayMongo dashboard, manatili sa **Test mode**.
2. **Developers → API keys**: kopyahin ang **secret key** na nagsisimula sa `sk_test_`.
3. **Developers → Webhooks → Create**:
   - URL: `https://your-site.netlify.app/api/paymongo-webhook`
     (kung preview ang tinetest, ang preview address ang ilagay. Bawat address ay may sariling webhook.)
   - Events: `checkout_session.payment.paid` (kailangan), `payment.failed`, `payment.refund.updated`
4. Kopyahin ang **signing secret** ng webhook na iyon. Nagsisimula ito sa `whsk_`.

## Hakbang 3. Ilagay sa Netlify

**Site configuration → Environment variables → Add a variable.** Iwanang "All scopes".

| Pangalan | Ilalagay |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon / publishable key |
| `SUPABASE_URL` | parehong Project URL |
| `SUPABASE_ANON_KEY` | parehong anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / sb_secret key (**lihim**) |
| `PAYMONGO_SECRET_KEY` | `sk_test_…` (**lihim**) |
| `PAYMONGO_WEBHOOK_SECRET` | `whsk_…` (**lihim**) |
| `PAYMONGO_PAYMENT_METHOD_TYPES` | `qrph` (dagdagan lang kung naka-enable sa account mo) |

Tandaan: **ang lihim na susi ay hindi kailanman nagsisimula sa `VITE_`.**
Lahat ng may `VITE_` ay napupunta sa public na code ng website.

Pagkatapos maglagay: **Deploys → Trigger deploy → Clear cache and deploy site**.
(Kailangan ito dahil binabasa lang ang mga `VITE_` habang binubuo ang site.)

## Hakbang 4. Pindutin ang Owner setup check

Buksan ito sa browser:

```
https://your-site.netlify.app/?setup-check
```

Pindutin ang **Run the check**. Makikita mo ang:

- **Ready**: ayos na
- **Missing**: may kulang na setting
- **Fix this**: may maling nailagay, at may sinasabi kung paano ayusin
- **Check / Note**: paalala lang

Hindi nito ipinapakita ang mga susi mo. Oo o hindi lang ang sagot nito.

Ang mga sinusuri nito:

- kumpleto ba ang limang Supabase settings, at magkapareho ba ang mga URL at public key;
- hindi ba napagpalit ang public key at ang lihim na key;
- naaabot ba ang Supabase, at bukas ba ang email sign-up;
- napatakbo na ba ang dalawang SQL file;
- `sk_test_` ba (test) o `sk_live_` (totoong pera) ang PayMongo key;
- may webhook bang nakaturo sa **eksaktong address** ng site na ito, naka-enable, at may `checkout_session.payment.paid`;
- tugma ba ang `PAYMONGO_WEBHOOK_SECRET` sa webhook na iyon;
- walang lihim na susi sa kahit anong `VITE_` na setting.

Kung lumabas ang "This copy of the site has no server functions", Netlify Drop o static preview ang gamit mo. Balikan ang "Bago ang lahat".

## Hakbang 5. Subukan bilang totoong user

Kapag "Sign-up is ready to test" at "Payments are ready (test mode)" na:

1. **Register**: pindutin ang **Sign in / Register** sa itaas, tapos **Create account**. Gumamit ng totoong email.
2. Buksan ang email at pindutin ang link. Dapat bumalik ka sa site na naka-sign in.
3. **Sign out**, tapos **Sign in** ulit.
4. **Forgot your password?**: subukan kung dumarating ang email at kung napapalitan ang password.
5. **Membership → Get 30 days**: magbayad gamit ang PayMongo **test** na paraan.
   - Hintayin ang "Confirming your payment". Mag-o-ON lang ang Pro kapag dumating ang pirmadong webhook.
   - Ang pagbukas lang ng success page ay **hindi** dapat mag-ON ng Pro.
6. **Profile & payments**: dapat nakalista ang bayad, may reference number.
7. Subukan din ang palpak na bayad at ang pag-cancel. Dapat tama ang lumalabas sa history.
8. Burahin ang test account: **Profile & payments → Delete my account**.

## Kapag pumasa na lahat

- Saka lang palitan ng `sk_live_` ang key, at gumawa ng **hiwalay na live webhook** na may sariling `whsk_` secret.
- Patakbuhin ulit ang `/?setup-check`. Dapat "LIVE money" na ang nakasulat.
- I-merge ang preview branch sa production branch.

## Mga karaniwang problema

| Nakikita mo | Ibig sabihin | Gawin |
|---|---|---|
| "Accounts are not connected yet" sa sign-up | Kulang ang `VITE_` na settings o hindi pa nag-redeploy | Ilagay ang settings, tapos **Clear cache and deploy site** |
| Hindi dumarating ang confirmation email | Libre ang Supabase email pero limitado kada oras | Maghintay, o mag-set up ng sariling SMTP sa Supabase |
| Bumabalik sa maling address pagka-click ng email link | Mali ang Site URL o Redirect URLs | Ayusin sa Supabase, Authentication, URL Configuration |
| Nagbayad pero hindi nag-Pro | Mali ang webhook address o secret | Patakbuhin ang `/?setup-check`. Sasabihin nito kung alin |
| "Secure checkout is not connected yet" | Kulang ang PayMongo settings | Ilagay ang `PAYMONGO_SECRET_KEY` at `PAYMONGO_WEBHOOK_SECRET` |
