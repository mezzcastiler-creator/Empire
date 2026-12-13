// Cloudflare Workers entry for InterviewMate. Serves the built site (dist) as static assets and runs the same
// server handlers as Netlify (netlify/functions/*.mts) for /api/*, so both hosts share one code path.
//
// Differences from Netlify, handled here:
//  - Environment: Worker vars and secrets are copied into process.env, which the handlers read.
//  - Visitor IP: from CF-Connecting-IP (Netlify gives context.ip), also written over x-nf-client-connection-ip.
//  - Daily AI quota: Netlify Blobs does not exist here, so counters live in Supabase (an atomic database call).
//  - Netlify's per-function rate limits do not exist here; the in-memory burst limiter and daily quotas still apply.

import process from "node:process";
import academyContent from "../netlify/functions/academy-content.mts";
import accountDelete from "../netlify/functions/account-delete.mts";
import adminPayments from "../netlify/functions/admin-payments.mts";
import billingHistory from "../netlify/functions/billing-history.mts";
import billingPlans from "../netlify/functions/billing-plans.mts";
import billingStatus from "../netlify/functions/billing-status.mts";
import coach from "../netlify/functions/coach.mts";
import copilotSuggest from "../netlify/functions/copilot-suggest.mts";
import fetchPage from "../netlify/functions/fetch-page.mts";
import generate from "../netlify/functions/generate.mts";
import learnerProgress from "../netlify/functions/learner-progress.mts";
import manualPayment from "../netlify/functions/manual-payment.mts";
import setupCheck from "../netlify/functions/setup-check.mts";
import status from "../netlify/functions/status.mts";
import { setPlatformQuotaStore, supabaseQuotaStore } from "../netlify/lib/quota";
import { pageMetaForPath, siteOriginFrom, withPageMeta } from "../shared/page-meta";

type Handler = (req: Request, context: { ip: string }) => Response | Promise<Response>;
const asHandler = (fn: unknown) => fn as Handler;

/** Same paths as each Netlify function's `config.path` (checked by tests/cloudflare-worker.test.ts). */
export const ROUTES: Record<string, Handler> = {
  "/api/academy-content": asHandler(academyContent),
  "/api/account-delete": asHandler(accountDelete),
  "/api/admin-payments": asHandler(adminPayments),
  "/api/billing-history": asHandler(billingHistory),
  "/api/billing-plans": asHandler(billingPlans),
  "/api/billing-status": asHandler(billingStatus),
  "/api/coach": asHandler(coach),
  "/api/copilot-suggest": asHandler(copilotSuggest),
  "/api/fetch-page": asHandler(fetchPage),
  "/api/generate": asHandler(generate),
  "/api/learner-progress": asHandler(learnerProgress),
  "/api/manual-payment": asHandler(manualPayment),
  "/api/setup-check": asHandler(setupCheck),
  "/api/status": asHandler(status),
};

/** The subset of a Workers KV namespace this file uses. */
export interface SiteKv {
  getWithMetadata<M>(key: string, options: { type: "arrayBuffer"; cacheTtl?: number }): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  get(key: string, options: { type: "json"; cacheTtl?: number }): Promise<unknown>;
}

export interface Env {
  /** Workers static assets (normal deploy with `wrangler deploy`). */
  ASSETS?: { fetch(request: Request): Promise<Response> };
  /** Fallback: site files stored in Workers KV by scripts/cloudflare-kv-upload.mjs (see docs/CLOUDFLARE-DEPLOY.md). */
  SITE_KV?: SiteKv;
  [name: string]: unknown;
}

const API_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

function copyEnv(env: Env): void {
  for (const [name, value] of Object.entries(env)) {
    if (typeof value === "string") process.env[name] = value;
  }
}

function withHeaders(response: Response): Response {
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(API_HEADERS)) if (!out.headers.has(name)) out.headers.set(name, value);
  return out;
}

setPlatformQuotaStore(() => supabaseQuotaStore(process.env));

export async function handleApi(request: Request, env: Env): Promise<Response> {
  copyEnv(env);
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  const handler = ROUTES[path];
  if (!handler) return withHeaders(Response.json({ error: "Not found" }, { status: 404 }));
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  // Handlers written for Netlify read the visitor's IP from x-nf-client-connection-ip. Cloudflare
  // never sets it, so without this every visitor shared one rate-limit bucket, and a visitor could
  // send their own value to dodge the limits. Replace whatever the visitor sent with the real IP.
  const headers = new Headers(request.headers);
  headers.set("x-nf-client-connection-ip", ip);
  const forwarded = new Request(request, { headers });
  try {
    return withHeaders(await handler(forwarded, { ip }));
  } catch {
    // Never echo internal errors (they can contain provider responses).
    return withHeaders(Response.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 }));
  }
}

const CONTENT_TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", map: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json", txt: "text/plain; charset=utf-8", xml: "application/xml",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", avif: "image/avif",
  gif: "image/gif", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
  mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", wasm: "application/wasm",
  glb: "model/gltf-binary", gltf: "model/gltf+json", hdr: "application/octet-stream", bin: "application/octet-stream",
};

let siteHeaders: Record<string, string> | null = null;

/** Serves the built site from Workers KV: exact file, else index.html for app routes (single-page app), with
 *  each page's own head tags; addresses that are not pages get the app with "Page not found" and status 404. */
export async function serveFromKv(request: Request, kv: SiteKv): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  if (!siteHeaders) siteHeaders = ((await kv.get("__headers", { type: "json", cacheTtl: 300 })) as Record<string, string> | null) ?? {};
  let pathname: string;
  try { pathname = decodeURIComponent(new URL(request.url).pathname); } catch { return new Response("Bad request", { status: 400 }); }
  let path = pathname.replace(/^\/+/, "");
  if (path === "" || path.endsWith("/")) path += "index.html";
  if (path.split("/").some((part) => part === ".." || part.startsWith("__"))) return new Response("Not found", { status: 404 });
  const immutable = path.startsWith("assets/");
  let file = await kv.getWithMetadata<{ sha?: string }>(path, { type: "arrayBuffer", cacheTtl: immutable ? 86400 : 60 });
  let servedPath = path;
  if (file.value === null) {
    const lastPart = path.split("/").pop() ?? "";
    if (lastPart.includes(".") && !lastPart.endsWith(".html")) return new Response("Not found", { status: 404, headers: siteHeaders });
    servedPath = "index.html";
    file = await kv.getWithMetadata<{ sha?: string }>(servedPath, { type: "arrayBuffer", cacheTtl: 60 });
    if (file.value === null) return new Response("Site files are missing. Run the Cloudflare upload.", { status: 503 });
  }
  const ext = servedPath.split(".").pop()?.toLowerCase() ?? "";
  const headers = new Headers(siteHeaders);
  headers.set("Content-Type", CONTENT_TYPES[ext] ?? "application/octet-stream");
  headers.set("Cache-Control", servedPath.startsWith("assets/") ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate");
  let body: ArrayBuffer | string = file.value;
  let status = 200;
  let etag = file.metadata?.sha ? `"${file.metadata.sha.slice(0, 32)}"` : null;
  if (servedPath === "index.html") {
    // The app's page: this address's title, description and canonical link, and 404 for unknown addresses.
    const { meta, found } = pageMetaForPath(pathname);
    const html = new TextDecoder().decode(file.value);
    const origin = siteOriginFrom(html);
    if (origin) body = withPageMeta(html, meta, origin);
    if (!found) status = 404;
    if (etag) etag = `"${file.metadata!.sha!.slice(0, 24)}-${meta.id}"`;
  }
  if (etag) {
    headers.set("ETag", etag);
    if (status === 200 && request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === "HEAD" ? null : body, { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) return handleApi(request, env);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    if (env.SITE_KV) return serveFromKv(request, env.SITE_KV);
    return new Response("Site files are not configured.", { status: 503 });
  },
};
