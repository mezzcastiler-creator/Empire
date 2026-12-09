# Pro content access control

## Public preview
`src/academy/free-preview-data.json` contains:
- 34 path titles and summaries
- 36 accessible preview lessons (3 Start Here lessons + 1 sample lesson for each other path)
- Title-only outlines for locked lessons
- 3 full starter templates and title-only outlines for the remaining templates

The public React bundle imports only `src/academy/catalog.ts`, which exports this preview data.

## Server-only Pro catalogue
The complete source data lives in `netlify/lib/academy/`. It is imported only by the Netlify function `netlify/functions/academy-content.mts`.

`GET /api/academy-content`:
1. Requires a same-origin request.
2. Requires a valid bearer token.
3. Verifies active Pro membership with `requireActivePro`.
4. Returns the full lesson bodies and all templates with the private JSON response helper.

The function rejects requests without a signed-in user or active subscription. Do not import `netlify/lib/academy` from any `src/` file; doing so would bundle premium course content into the public site.

## AI endpoint access
Real-resume generation and custom live-copilot suggestions also require active Pro membership and paid Gemini configuration. Local practice remains available without sending personal data to Gemini.

## Deployment requirement
This access model depends on Netlify Functions and Supabase service credentials. A static-only manual deploy without functions cannot enforce Pro access. Deploy through the configured Netlify build so functions are included.
