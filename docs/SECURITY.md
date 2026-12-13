# Security and abuse prevention

## Free-tier privacy gate

- With `GEMINI_TIER=free` (the default), `/api/generate` refuses to process resume or real-profile material.
- `/api/copilot-suggest` permits free-tier calls only when the request is marked as demo mode **and** the submitted profile matches the canonical fictional demo profile held in shared server code and the question matches a fixed scripted sample. Arbitrary live transcript text and preceding context are not sent to the free-tier model. A client-supplied demo flag alone is not trusted.
- Real resume extraction, profile preparation and live answers require a correctly configured paid Gemini API tier. Set `GEMINI_TIER=paid` only after verifying billing and the current provider terms.

## API key
- `GEMINI_API_KEY` exists only in Netlify environment variables and in server functions. It is never sent to the browser, never in the repository, and `/api/status` reports only whether it's set.

## Abuse prevention (free-tier compatible)
AI endpoints (`/api/generate`, `/api/copilot-suggest`) are protected by three layers:

1. **Netlify platform rate limits**, declared in each function's `config.rateLimit`, per visitor IP:
   - copilot: 20 requests / 60 s; generate: 10 requests / 60 s.
   - Available on Netlify's Free plan, which allows 2 code-based rules per project (both are used here).
2. **Daily quotas in Netlify Blobs** (`netlify/lib/quota.ts`):
   - per visitor: `AI_DAILY_LIMIT_PER_VISITOR` (default 150), per site: `AI_DAILY_LIMIT_SITE` (default 1000).
   - Keys hold only a salted SHA-256 hash of the IP plus the UTC date. Raw IPs are never stored.
   - Counters use conditional writes (ETags) and retry on contention.
   - If Blobs is unreachable, requests are allowed ("fail open") so an outage doesn't break interviews; layer 1 still applies.
3. An **in-memory burst limiter** and a **same-origin check** in each function.

Other protections: request size limits, strict input validation, SSRF-safe page fetcher (blocks private and metadata IPs, re-checks every redirect), and security headers in `netlify.toml`.

**Limits of this approach:** IP-based limits can be bypassed with many IPs, and visitors behind one shared IP share a quota. For a large public launch, add sign-in or a CAPTCHA (e.g. Cloudflare Turnstile has a free tier) and move to the paid Gemini tier.

## Logging
Functions log only error categories (e.g. `model gemini-3.8-flash failed: rate_limited`). Resumes, transcripts, questions, profiles and answers are never logged. A unit test checks that copilot error logs contain no profile or question text.

## Data storage
No database. Nothing about the user is stored server-side; Blobs holds only the anonymous daily counters above.


## v3.7 premium content boundary
- The browser bundle imports only `src/academy/free-preview-data.json` through `src/academy/catalog.ts`.
- Full paid lesson bodies and full template contents are stored under `netlify/lib/academy/` and imported only by the serverless `/api/academy-content` function.
- That endpoint requires same-origin access, a signed-in Supabase bearer token, and an active Pro subscription verified server-side. Responses are `no-store`.
- Do not import `netlify/lib/academy/catalog.ts` from any `src/` module. Doing so would expose premium course content in the public bundle.
- Front-end locks are for UX only. The server endpoint and server-side AI endpoint guards are the access-control boundary.
- The Supabase service-role key and the Gemini API key must remain server-side (Cloudflare Worker secrets or Netlify environment variables), never `VITE_`. PayMongo was removed in v3.14: delete any `PAYMONGO_*` values still saved.
- GCash payments: the amount comes from the server, a Ref. No. is accepted once, members can't approve or see others' payments, owners can't approve their own, and only an approval at /admin adds Pro days (`docs/QR-PAYMENTS.md`, `docs/AUDIT-v3.14.md`).
