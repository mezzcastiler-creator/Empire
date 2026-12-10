// Where the site owner changes server settings, for messages meant for the owner.
// The Cloudflare worker sets HOSTING=cloudflare (wrangler.jsonc); anything else is Netlify.
import process from "node:process";

type Env = Record<string, string | undefined>;

export function onCloudflare(env: Env = process.env): boolean {
  return env.HOSTING === "cloudflare";
}

/** "Cloudflare (…)" or "Netlify (…)": the screen where settings and secrets are added. */
export function settingsPlace(env: Env = process.env): string {
  return onCloudflare(env)
    ? "Cloudflare (Workers & Pages, app, Settings, Variables and Secrets)"
    : "Netlify (Site configuration, Environment variables)";
}

/** What the owner does after changing a setting so the live site uses it. */
export function redeployHint(env: Env = process.env): string {
  return onCloudflare(env) ? "then deploy again (npm run deploy:cloudflare-kv)" : 'then run "Clear cache and deploy site"';
}
