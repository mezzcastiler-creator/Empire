# Deploy InterviewMate from an Android phone

## v3.11: read this first

- **Netlify credits:** until **2026-12-28** this Netlify account has no free credits left, so Netlify skips every new deploy ("Skipped due to account credit usage exceeded"), whoever starts it (Claude, you, Git or the CLI). Add credits or upgrade in Netlify to deploy sooner (paid, your choice).
- **All settings are already in Netlify** (the 5 Supabase variables and the Gemini key). You only need to deploy the code.
- **The code is already on GitHub:** repository `mezzcastiler-creator/Empire`, branch `claude/bold-planck-36uecy`. You don't need to upload the ZIP anywhere: link that repository to the site (below) and Netlify builds it.
- **Do not use Netlify Drop for this site.** Drop does not run Netlify Functions, so the AI coach, sign-up checks and payments would stop working on the live site.

### Easiest: link the GitHub repository (phone is fine)

1. app.netlify.com → **interviewmate-v310** → **Project configuration → Build & deploy → Continuous deployment → Link repository**.
2. Choose **GitHub** and allow access → pick **mezzcastiler-creator/Empire**.
3. **Branch to deploy:** `claude/bold-planck-36uecy`. Build command and publish folder come from `netlify.toml` (`npm run build`, `dist`); leave them as they are.
4. Tap **Deploy**. Open the deploy log; if it fails, copy the first red error and send it to Claude.
5. When it is published, open `https://interviewmate-v310.netlify.app/api/setup-check`: `accountsReady` should be `true`.

### On a computer: Netlify CLI with the ZIP

1. Install Node.js 22. Unzip `InterviewMate-v3.11-source.zip` and open a terminal in that folder.
2. `npm ci`
3. `npx netlify login`
4. `npx netlify link --id 79bf83c4-0a0f-42ff-96df-bcb9582bee3f`
5. `npx netlify deploy --build --prod`

## Older notes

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

### Uploading the v3.8 ZIP from an Android phone (GitHub website)

1. Extract `InterviewMate-v3.8.0-source.zip` with the Files app. `package.json`, `netlify.toml` and the `netlify/` folder are at the top level.
2. In Chrome, open your repository on github.com (switch to "Desktop site" if the upload button is missing).
3. Create a new branch, for example `v3-8-preview`, so production is not touched.
4. **Add file → Upload files**, select the extracted files and folders, and commit to that branch.
5. Netlify builds a **branch deploy / deploy preview** for that branch. Test it (see `docs/OWNER-SETUP-GUIDE.md`).
6. Only when the preview passes, merge the branch into the production branch.

## Git-connected Netlify vs Netlify Drop

| | Git-connected site (recommended) | Netlify Drop |
|---|---|---|
| Builds the source | Yes, in Netlify's cloud | No. You upload already-built files |
| Netlify Functions (accounts, payments, Pro content, AI) | **Work** | **Do not work.** Drop publishes static files only |
| Sign-in, checkout, Pro lessons | Work once keys are set | Not available |
| Use it for | The real site and previews | A **limited front-end demo** only |

## If using Netlify Drop

Only upload the contents of a successful build output folder (`dist`) to a manual static deploy. A `dist` folder must first be created by running `npm ci` and `npm run build` in a build environment. The source ZIP does not contain that build output.

A Drop deploy is a **limited front-end demo**: the home page, free lessons, the 16 career tools, the microphone test and the scripted demo work, but accounts, payments, Pro content and AI answers do not, because Drop does not run Netlify Functions. Label it as a demo wherever you share it.

## Required environment variables

Use `.env.example`, `docs/OWNER-SETUP-GUIDE.md`, `docs/ENVIRONMENT-VARIABLES.md` and `docs/SETUP-AUTH-BILLING.md` as the source of truth. Never put secret API keys in frontend code or upload them in a public repository. Supabase must be configured before real registration, and GCash payments open only after the steps in `docs/QR-PAYMENTS.md` (PayMongo was removed in v3.14).

## Safe rollout

Deploy to a separate preview first. Do not replace the existing production URL until the build passes, account flows work, payments are tested in provider test mode, and the microphone is checked on an actual phone or second device.
