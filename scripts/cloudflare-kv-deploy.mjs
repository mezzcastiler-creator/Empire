// Fallback Cloudflare deploy for places where Wrangler's static-asset upload is blocked (for example a network proxy
// that rewrites the Authorization header). It stores the built site in Workers KV and deploys the worker without the
// assets section. Normal deploys should use `npm run deploy:cloudflare` instead.
//
// Needs CLOUDFLARE_API_TOKEN (Edit Cloudflare Workers) and CLOUDFLARE_ACCOUNT_ID in the environment.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { readWranglerVars } from "./cloudflare-build.mjs";

const API = "https://api.cloudflare.com/client/v4";
const NAMESPACE_TITLE = "interviewmate-site";
const GENERATED_CONFIG = "wrangler.kv.generated.jsonc";

export function listFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

/** Parses the "/*" block of a _headers file into { name: value }. */
export function parseHeadersFile(text) {
  const headers = {};
  let inAll = false;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) { inAll = line.trim() === "/*"; continue; }
    const match = inAll && line.match(/^\s+([A-Za-z0-9-]+):\s*(.*)$/);
    if (match) headers[match[1]] = match[2];
  }
  return headers;
}

/** Decides which files must be uploaded: new or changed content compared with the stored manifest. */
export function changedFiles(files, manifest) {
  return files.filter((file) => manifest[file.key] !== file.sha);
}

async function cf(path, init = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const response = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  return response;
}

async function cfJson(path, init) {
  const response = await cf(path, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new Error(`${init?.method ?? "GET"} ${path} failed: ${response.status} ${JSON.stringify(body.errors ?? body).slice(0, 300)}`);
  return body.result;
}

async function main() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!process.env.CLOUDFLARE_API_TOKEN || !account) throw new Error("Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.");

  execFileSync("node", ["scripts/cloudflare-build.mjs"], { stdio: "inherit" });

  const namespaces = await cfJson(`/accounts/${account}/storage/kv/namespaces?per_page=100`);
  let namespace = namespaces.find((ns) => ns.title === NAMESPACE_TITLE);
  if (!namespace) {
    namespace = await cfJson(`/accounts/${account}/storage/kv/namespaces`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: NAMESPACE_TITLE }) });
    console.log(`Created KV namespace ${NAMESPACE_TITLE}.`);
  }
  const base = `/accounts/${account}/storage/kv/namespaces/${namespace.id}`;

  const files = listFiles("dist")
    .map((full) => {
      const key = relative("dist", full).split(sep).join("/");
      const data = readFileSync(full);
      return { key, data, sha: createHash("sha256").update(data).digest("hex") };
    })
    .filter((file) => file.key !== "_headers");
  const manifestResponse = await cf(`${base}/values/__manifest`);
  const manifest = manifestResponse.ok ? await manifestResponse.json() : {};
  const toUpload = changedFiles(files, manifest).sort((a, b) => Number(a.key.endsWith(".html")) - Number(b.key.endsWith(".html")));
  console.log(`${files.length} site files, ${toUpload.length} new or changed.`);

  // KV bulk writes: at most 10,000 pairs and 100 MB per request; keep batches small.
  let batch = [];
  let batchBytes = 0;
  const flush = async () => {
    if (!batch.length) return;
    await cfJson(`${base}/bulk`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(batch) });
    batch = [];
    batchBytes = 0;
  };
  for (const file of toUpload) {
    const value = file.data.toString("base64");
    if (batchBytes + value.length > 40 * 1024 * 1024) await flush();
    batch.push({ key: file.key, value, base64: true, metadata: { sha: file.sha } });
    batchBytes += value.length;
  }
  await flush();

  const headers = parseHeadersFile(readFileSync("dist/_headers", "utf8"));
  const newManifest = Object.fromEntries(files.map((file) => [file.key, file.sha]));
  await cfJson(`${base}/bulk`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([
      { key: "__headers", value: JSON.stringify(headers) },
      { key: "__manifest", value: JSON.stringify(newManifest) },
    ]),
  });

  const mainText = readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "");
  const config = JSON.parse(mainText);
  delete config.assets;
  config.kv_namespaces = [{ binding: "SITE_KV", id: namespace.id }];
  config.vars = readWranglerVars(readFileSync("wrangler.jsonc", "utf8"));
  writeFileSync(GENERATED_CONFIG, `// Generated by scripts/cloudflare-kv-deploy.mjs. Do not edit.\n${JSON.stringify(config, null, 2)}\n`);
  execFileSync("npx", ["--yes", "wrangler@4.172.1", "deploy", "-c", GENERATED_CONFIG], { stdio: "inherit" });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
