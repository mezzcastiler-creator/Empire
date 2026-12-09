# Deploy InterviewMate from an Android phone

## Important: source ZIP vs built website

The project ZIP contains source code, Netlify Functions, and configuration. It is **not** a compiled `dist` website. Netlify Drop's manual static deploy expects already-built files. Do not rename the source ZIP or assume it is ready to publish as static files.

## Recommended phone-only route: connect a Git repository to Netlify

1. Keep a backup of the currently deployed Netlify site.
2. Put the project source files in the Git repository connected to your Netlify site. If the repository is already connected, update that repository rather than creating a different production site.
3. In Netlify, open the site and check **Site configuration → Build & deploy**.
4. Confirm the build command is `npm run build` and the publish directory is `dist`. The included `netlify.toml` also defines the Functions directory and Node 22.
5. Netlify will install the dependencies and build the project in its cloud environment.
6. Open the deploy log. If it fails, copy the first red error and send it for diagnosis.
7. Test the generated preview URL before publishing it to the main site.

## If using Netlify Drop

Only upload the contents of a successful build output folder (`dist`) to a manual static deploy. A `dist` folder must first be created by running `npm ci` and `npm run build` in a build environment. The current source ZIP does not contain that build output.

## Required environment variables

Use `.env.example` and `docs/SETUP-AUTH-BILLING.md` as the source of truth. Never put secret API keys in frontend code or upload them in a public repository. Supabase and PayMongo must be configured before real registration and payments are enabled.

## Safe rollout

Deploy to a separate preview first. Do not replace the existing production URL until the build passes, account flows work, payments are tested in provider test mode, and the microphone is checked on an actual phone or second device.
