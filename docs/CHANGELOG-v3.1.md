# InterviewMate AI v3.1 engineering patch

This patch focuses on correctness, privacy and backend reliability.

## Fixes
- Removed legacy `temperature` generation parameters from Gemini 3.8 Flash requests and normalised thinking levels to the API enum form (`LOW`).
- Added nested candidate/job profile normalisation at both generation and live-copilot request boundaries.
- Moved daily quota consumption after request validation so malformed requests do not consume AI allowances.
- Added a Netlify client-IP header fallback for serverless visitor limits.
- Tightened origin checks when the `Origin` header is absent.
- Made streamed generation cancel the upstream Gemini request when the browser disconnects; timeout errors remain visible to the client.
- Added source-claim matching and checks for uncited factual action statements; alternatives now require their own source-backed claims.
- Prevented unsupported negative-experience claims from being treated as facts in prompts and demo answers.
- Restricted the Gemini free tier to the built-in fictional demo profile. Real resume analysis and real-profile live answers require a paid tier; the server verifies the demo profile and scripted question rather than trusting the client flag. Arbitrary live transcript text is blocked on the free tier.
- Added microphone-test and live-mode notices for the free-tier restriction.

## Validation performed here
- All 47 TypeScript/TSX files passed TypeScript transpilation syntax checks.
- Core backend/shared modules passed strict TypeScript checking.
- Targeted Node smoke tests passed for nested request normalisation, origin checks, Gemini request configuration, answer verification, demo answers, streaming and cancellation.
- Full `npm test` and `npm run build` were not run because `npm ci` could not complete in this environment (dependency installation timed out). Run the full commands in Netlify or a connected development environment before public deployment.

## Integration check (after applying the patch)
- Fixed one TypeScript error: unused `DEMO_PROFILE` import in `src/live/demo.ts` (it is still re-exported). Without this fix `npm run build` fails.
- `npm ci` (0 vulnerabilities), `npm run typecheck`, `npm test` (105 tests) and `npm run build` all pass.
- All four Netlify functions bundle with esbuild.
- 63 end-to-end browser checks pass at phone width, including the new free-tier rules (scripted demo allowed; custom questions and real resume analysis blocked).
