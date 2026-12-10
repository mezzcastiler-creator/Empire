// Builds the site for Cloudflare: runs the normal Vite build with the public VITE_ values from wrangler.jsonc,
// then writes dist/_headers with the same security headers as netlify.toml (one source of truth).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

export function readWranglerVars(text) {
  const stripped = text.replace(/^\s*\/\/.*$/gm, "");
  return JSON.parse(stripped).vars ?? {};
}

/** Turns netlify.toml [[headers]] blocks into Cloudflare/Netlify `_headers` file text. */
export function headersFileFromNetlifyToml(toml) {
  const blocks = toml.split(/^\[\[headers\]\]\s*$/m).slice(1);
  const out = [];
  for (const block of blocks) {
    const body = block.split(/^\[\[(?!headers)/m)[0];
    const path = body.match(/^\s*for\s*=\s*"([^"]+)"/m)?.[1];
    if (!path) continue;
    const values = body.split(/^\s*\[headers\.values\]\s*$/m)[1] ?? "";
    const lines = [...values.matchAll(/^\s*([A-Za-z0-9-]+)\s*=\s*"((?:[^"\\]|\\.)*)"\s*$/gm)].map(([, name, value]) => `  ${name}: ${value}`);
    if (lines.length) out.push(path, ...lines);
  }
  return out.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const vars = readWranglerVars(readFileSync("wrangler.jsonc", "utf8"));
  const env = { ...process.env };
  for (const [name, value] of Object.entries(vars)) if (name.startsWith("VITE_")) env[name] = String(value);
  execFileSync("npx", ["vite", "build"], { stdio: "inherit", env });
  writeFileSync("dist/_headers", headersFileFromNetlifyToml(readFileSync("netlify.toml", "utf8")));
  console.log("Wrote dist/_headers for Cloudflare.");
}
