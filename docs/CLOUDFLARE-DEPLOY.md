# Cloudflare deploy (free plan)

InterviewMate runs on **Cloudflare Workers**, on the free plan, at **https://app.interviewmate-ai.workers.dev**. **This is the live address now** (first deployed 2026-12-10). It is the same code as the Netlify site: `cloudflare/worker.ts` serves the built site and runs the same server handlers from `netlify/functions/` for every `/api/...` address.

Why: on 2026-12-10 the Netlify account ran out of free credits, which pauses all new Netlify deploys until 2026-12-28. Cloudflare's free plan allows commercial use and has server functions.

## What is different from Netlify

| | Netlify | Cloudflare |
|---|---|---|
| Server handlers | `netlify/functions/*.mts` | the same files, called from `cloudflare/worker.ts` |
| Settings (environment variables) | Netlify dashboard | public ones in `wrangler.jsonc` → `vars`; secrets as Worker secrets |
| Daily AI limits | Netlify Blobs | Supabase table `ai_quota` + function `interviewmate_bump_quota` (server-only) |
| Per-minute rate limit per function | Netlify's `rateLimit` | not available; the in-memory burst limiter and the daily limits still apply |
| Security headers | `netlify.toml` | `dist/_headers`, generated from `netlify.toml` by `npm run build:cloudflare` |
| AI (Gemini) | Netlify AI Gateway supplied the key | needs `GEMINI_API_KEY` as a Worker secret (free key from Google AI Studio). Without it the coach uses the quick check |
| Owner messages ("add X in …") | say Netlify | say Cloudflare, because `wrangler.jsonc` sets the public var `HOSTING=cloudflare` (`netlify/lib/hosting.ts`) |
| Site files | Netlify CDN | Workers static assets, or Workers KV with the fallback deploy below |
| Free-plan limits | 300 credits a month | 100,000 requests a day; with the KV fallback, also 100,000 KV reads a day (each page or file served is one read; repeat visits mostly hit the browser cache) |

## Secrets (never in Git)

Set in **Cloudflare dashboard → Workers & Pages → app → Settings → Variables and Secrets → Add → Type: Secret**, or with `npx wrangler secret put NAME`:

| Name | Needed for |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | accounts, Pro, progress sync, daily AI limits |
| `QUOTA_SALT` | hashing visitor IPs for the daily limits (any long random text) |
| `GEMINI_API_KEY` | AI coach feedback (optional) |

PayMongo was removed in v3.14. If `PAYMONGO_SECRET_KEY` or `PAYMONGO_WEBHOOK_SECRET` are still saved here, delete them (`npx wrangler secret delete PAYMONGO_SECRET_KEY`, same for the other). They are never read. GCash payments need no secret: see `docs/QR-PAYMENTS.md`.

Public values go in `wrangler.jsonc` under `vars`. Before payments can open, add `"VITE_SUPPORT_EMAIL": "<an inbox you check>"` there and redeploy.

## Deploy from a computer

1. Node.js 22, then `npm ci`.
2. Create a Cloudflare API token (**My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"**; delete the Zone policy if you have no domain).
3. `CLOUDFLARE_API_TOKEN=<token> npm run deploy:cloudflare`

`npm run deploy:cloudflare` builds the site with the public values from `wrangler.jsonc`, writes `dist/_headers`, and deploys with Wrangler.

### Fallback: site files in Workers KV (`npm run deploy:cloudflare-kv`)

Use this when Wrangler's static-asset upload fails with **401** (it did from the cloud session that set this up: its network proxy replaces the upload token Wrangler uses for assets). It needs the same token, plus `CLOUDFLARE_ACCOUNT_ID`.

```bash
CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=<account id> npm run deploy:cloudflare-kv
```

What it does (`scripts/cloudflare-kv-deploy.mjs`):
1. Builds the site (same as above).
2. Finds or creates the KV namespace `interviewmate-site`.
3. Uploads only the files whose SHA-256 changed since the last deploy (the list is kept in the key `__manifest`), HTML last, plus the headers from `dist/_headers` (key `__headers`).
4. Writes `wrangler.kv.generated.jsonc` (ignored by Git: the normal config without `assets`, with the KV binding `SITE_KV`) and deploys the worker with it.

The worker serves from `ASSETS` when it exists, otherwise from `SITE_KV` (`serveFromKv` in `cloudflare/worker.ts`): exact file, else the app's `index.html` for page addresses, 404 for missing files, ETag and 304, `assets/` cached for a year, everything else revalidated. KV keys that start with `__` and paths with `..` are never served.

The live site was deployed this way on 2026-12-10.

## Checked on the live site (2026-12-10)

- Home, a deep link (`/practice`), security headers (CSP, X-Frame-Options, Permissions-Policy, Referrer-Policy), unknown API → 404, missing file → 404.
- `/api/setup-check`: `accountsReady: true` (all five Supabase settings, sign-up open, tables ready). Payments: not ready (at that time, v3.13.1: no admin yet).
- Real sign-up in a phone-size browser: account created, signed in, `/api/billing-status`, `/api/learner-progress`, `/api/billing-history` answered 200 for the new member, then `/api/account-delete` removed it (the server key works on Cloudflare). The database had no test users or orphan profiles left.
- Daily AI limit function on the real Supabase project: allows up to the limit, then refuses; the public key gets "permission denied". The test row was deleted.
- `/api/fetch-page` with a public web page (works on Cloudflare, including the address safety check) and same-origin protection (403 without the site's origin).
- Not checked: the AI coach with Gemini (no `GEMINI_API_KEY` yet), and payments (no admin yet).

v3.14 was deployed on 2026-12-13 (KV method above, after running `supabase/schema.sql` on the database first). From a cloud session behind a network proxy, add `NODE_USE_ENV_PROXY=1` to the deploy command so Node's own requests use the proxy. Live checks: `docs/AUDIT-v3.14.md`, section 12. To open payments, follow `docs/QR-PAYMENTS.md`.

## Supabase

Supabase Auth allows both addresses for sign-in links: `https://app.interviewmate-ai.workers.dev/**` and `https://interviewmate-v310.netlify.app/**`.
