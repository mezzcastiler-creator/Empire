INTERVIEWMATE AI v3.8.0 (Elite Career Studio): NETLIFY DEPLOY PACKAGE

IMPORTANT: This ZIP is packaged with the project files at the ROOT.
After extraction, package.json and netlify.toml must be visible immediately.
Do not upload an extra parent folder containing the project folder.

Netlify build settings:
  Build command: npm run build
  Publish directory: dist
  Functions directory: netlify/functions
  Node version: 22

The production build command is `vite build`.
Strict TypeScript checks remain available as `npm run typecheck`.
Full validation: `npm run verify` (typecheck, build, then all tests).

This is a SOURCE project, not a precompiled dist folder. Deploy it through
a Git-connected Netlify site so Netlify builds it and deploys the Functions.
A Netlify Drop upload of a built dist folder is only a limited front-end
demo: no accounts, payments, Pro content or AI answers.

Before going live, follow docs/OWNER-SETUP.md (Supabase SQL, environment
variables) and docs/QR-PAYMENTS.md (GCash QR payments, admin account, support
email; PayMongo was removed in v3.14), and test a deploy preview first.
Phone-only steps: docs/PHONE-DEPLOYMENT.md.

If a deployment still fails, open the deployment's Deploy log and share
the first detailed error lines above the final exit-code summary.
