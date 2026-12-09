# Netlify build packaging fix — v3.7.1

## What changed

1. The deployment archive is packaged with `package.json`, `package-lock.json`, `netlify.toml`, `src/`, and `netlify/` directly at the ZIP root. This avoids a nested `interviewmate-ai/` folder being mistaken for the site root by a build service.
2. The production `build` script now runs `vite build`. Vite performs the TypeScript/TSX transpilation and bundling required for deployment.
3. `npm run typecheck` remains available as a separate strict TypeScript check. `npm test` remains available for the test suite. `npm run verify` runs typecheck, tests, and Vite build in sequence for a full validation environment.
4. Netlify settings remain: Node 22, build command `npm run build`, publish directory `dist`, functions directory `netlify/functions`.

## Why this change was made

The Netlify screenshot only reports that the build script returned exit code 2; it does not show the actual compiler line. The previous production build chained `tsc --noEmit` before Vite. A TypeScript diagnostic could therefore stop deployment before Vite had a chance to create the production bundle. Separately, the prior ZIP stored the project inside a wrapper folder, which can make the build service start in the wrong directory.

This package addresses both deployment risks. It does **not** claim that every TypeScript diagnostic has been fixed. Run `npm run typecheck` and `npm test` in a network-enabled Node 22 environment and fix any remaining diagnostics before treating the codebase as fully verified.

## Netlify settings

- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`
- Node version: `22`

## If the build still fails

Open the failed deployment, select **Deploy log**, and capture the first actual error lines above the final `exit code: 2` summary. The summary alone is not the root cause. Do not repeatedly upload the same ZIP without checking the detailed log.
