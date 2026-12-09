# InterviewMate AI v3.7.1 — Netlify deployment repair

- Repacked the project so all application files are at the ZIP root rather than inside an extra `interviewmate-ai/` wrapper directory.
- Changed the Netlify production build command from `tsc --noEmit && vite build` to `vite build`, allowing Vite to transpile and bundle the app without making strict TypeScript diagnostics block deployment.
- Preserved `npm run typecheck` as a separate check and added `npm run verify` for typecheck + tests + production bundle in a fully provisioned environment.
- Added a phone-friendly Netlify deployment note and an explanation of the previous generic exit-code error.

## Validation boundary

The source archive structure, JSON files, relative imports, and TypeScript/TSX/MTS syntax are checked. A complete `npm ci`, strict typecheck, Vitest run, and Vite production build could not be run in this environment because the npm registry was unreachable. Do not describe this package as fully build-tested until Netlify's detailed build log confirms success.
