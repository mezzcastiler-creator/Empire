// The Cloudflare worker must expose exactly the same /api routes as Netlify, serve the site for every other path,
// never leak internal errors, and keep secrets out of the committed config.
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { ROUTES, handleApi, serveFromKv, type Env, type SiteKv } from "../cloudflare/worker";

type BuildModule = { headersFileFromNetlifyToml(toml: string): string; readWranglerVars(text: string): Record<string, string> };
const loadBuild = async () => (await import("../scripts/cloudflare-build.mjs" as string)) as BuildModule;

const assets = () => ({ fetch: vi.fn(async () => new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } })) });
const envWith = (extra: Record<string, string> = {}): Env => ({ ASSETS: assets(), ...extra });
const savedEnv = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key];
  Object.assign(process.env, savedEnv);
});

describe("Cloudflare worker", () => {
  it("has a route for every Netlify function, at the same path", async () => {
    const files = readdirSync(new URL("../netlify/functions", import.meta.url)).filter((f) => f.endsWith(".mts"));
    const paths: string[] = [];
    for (const file of files) {
      const mod = (await import(`../netlify/functions/${file}`)) as { config?: { path?: string } };
      paths.push(String(mod.config?.path));
    }
    expect(paths.sort()).toEqual(Object.keys(ROUTES).sort());
  });

  it("serves the site (static assets) for every non-API path", async () => {
    const env = envWith();
    const response = await worker.fetch(new Request("https://app.example/academy/lesson-1"), env);
    expect(response.status).toBe(200);
    expect(env.ASSETS!.fetch).toHaveBeenCalledTimes(1);
  });

  it("runs the real handler for /api/status with the worker's variables, plus safety headers", async () => {
    const env = envWith({ GEMINI_API_KEY: "test-key", GEMINI_TIER: "free" });
    const response = await worker.fetch(new Request("https://app.example/api/status"), env);
    expect(response.status).toBe(200);
    expect(env.ASSETS!.fetch).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ aiConfigured: true, tier: "free" });
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });

  it("answers 404 for an unknown API path instead of the site", async () => {
    const response = await handleApi(new Request("https://app.example/api/nope"), envWith());
    expect(response.status).toBe(404);
  });

  it("never shows internal error details", async () => {
    const original = ROUTES["/api/status"];
    ROUTES["/api/status"] = () => { throw new Error("secret provider detail sk_test_123"); };
    try {
      const response = await handleApi(new Request("https://app.example/api/status"), envWith());
      expect(response.status).toBe(500);
      expect(await response.text()).not.toMatch(/sk_test|provider detail/);
    } finally {
      ROUTES["/api/status"] = original;
    }
  });

  it("passes the visitor IP from Cloudflare to the handler", async () => {
    const original = ROUTES["/api/status"];
    const seen = vi.fn(() => Response.json({ ok: true }));
    ROUTES["/api/status"] = seen;
    try {
      await handleApi(new Request("https://app.example/api/status", { headers: { "cf-connecting-ip": "203.0.113.5" } }), envWith());
      expect((seen.mock.calls[0] as unknown[])[1]).toEqual({ ip: "203.0.113.5" });
    } finally {
      ROUTES["/api/status"] = original;
    }
  });

  it("writes the real visitor IP over a spoofed x-nf-client-connection-ip, and keeps the body", async () => {
    const original = ROUTES["/api/status"];
    const seen = vi.fn(async (req: Request) => Response.json({ ip: req.headers.get("x-nf-client-connection-ip"), body: await req.text(), auth: req.headers.get("authorization") }));
    ROUTES["/api/status"] = seen;
    try {
      const response = await handleApi(new Request("https://app.example/api/status", {
        method: "POST",
        headers: { "cf-connecting-ip": "203.0.113.5", "x-nf-client-connection-ip": "1.2.3.4", authorization: "Bearer t" },
        body: "{\"a\":1}",
      }), envWith());
      expect(await response.json()).toEqual({ ip: "203.0.113.5", body: "{\"a\":1}", auth: "Bearer t" });
    } finally {
      ROUTES["/api/status"] = original;
    }
  });
});

describe("Cloudflare build files", () => {
  it("_headers carries every security header from netlify.toml", async () => {
    const { headersFileFromNetlifyToml } = await loadBuild();
    const toml = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
    const file = headersFileFromNetlifyToml(toml);
    expect(file.startsWith("/*\n")).toBe(true);
    for (const name of ["X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Content-Security-Policy"]) {
      expect(file).toContain(`  ${name}: `);
    }
    expect(file).toContain("frame-ancestors 'none'");
  });

  it("wrangler.jsonc holds only public values", async () => {
    const { readWranglerVars } = await loadBuild();
    const vars = readWranglerVars(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
    expect(Object.keys(vars).sort()).toEqual(["GEMINI_TIER", "HOSTING", "SUPABASE_ANON_KEY", "SUPABASE_URL", "VITE_SUPABASE_ANON_KEY", "VITE_SUPABASE_URL"]);
    for (const value of Object.values(vars)) {
      expect(value).not.toMatch(/^sb_secret_|^sk_|^whsk_|service_role/);
    }
    expect(vars.HOSTING).toBe("cloudflare");
    expect(vars.SUPABASE_ANON_KEY).toBe(vars.VITE_SUPABASE_ANON_KEY);
    expect(vars.SUPABASE_URL).toBe(vars.VITE_SUPABASE_URL);
  });
});

function fakeKv(files: Record<string, string>): SiteKv & { reads: string[] } {
  const reads: string[] = [];
  return {
    reads,
    async getWithMetadata<M>(key: string) {
      reads.push(key);
      if (!(key in files)) return { value: null, metadata: null };
      return { value: new TextEncoder().encode(files[key]).buffer as ArrayBuffer, metadata: { sha: `sha-${key}` } as M };
    },
    async get(key: string) {
      return key === "__headers" ? { "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'self'" } : null;
    },
  };
}

describe("Cloudflare KV fallback for site files", () => {
  const kv = () => fakeKv({ "index.html": "<!doctype html><title>InterviewMate</title>", "assets/app-123.js": "console.log(1)", "__manifest": "{}" });

  it("serves the home page with the security headers", async () => {
    const response = await serveFromKv(new Request("https://app.example/"), kv());
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'self'");
    expect(await response.text()).toContain("InterviewMate");
  });

  it("serves hashed files with long caching and app pages with index.html", async () => {
    const asset = await serveFromKv(new Request("https://app.example/assets/app-123.js"), kv());
    expect(asset.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(asset.headers.get("cache-control")).toContain("immutable");
    const route = await serveFromKv(new Request("https://app.example/academy"), kv());
    expect(route.status).toBe(200);
    expect(await route.text()).toContain("InterviewMate");
  });

  it("answers an address that is not a page with the app and status 404", async () => {
    const route = await serveFromKv(new Request("https://app.example/academy/lesson-1"), kv());
    expect(route.status).toBe(404);
    expect(route.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(route.headers.get("x-frame-options")).toBe("DENY");
    expect(await route.text()).toContain("InterviewMate");
    expect((await serveFromKv(new Request("https://app.example/old-page.html"), kv())).status).toBe(404);
  });

  it("writes each page's title, description and canonical link into the page head", async () => {
    const head = '<!doctype html><html><head><meta name="description" content="Home text" /><title>Home</title><link rel="canonical" href="https://site.example/" /><meta property="og:url" content="https://site.example/" /></head><body></body></html>';
    const store = () => fakeKv({ "index.html": head });
    const academy = await serveFromKv(new Request("https://app.example/academy/"), store());
    const html = await academy.text();
    expect(academy.status).toBe(200);
    expect(html).toContain("<title>VA Academy: learn virtual assistant skills | InterviewMate AI</title>");
    expect(html).toContain('<link rel="canonical" href="https://site.example/academy" />');
    expect(html).toContain('<meta property="og:url" content="https://site.example/academy" />');
    expect(html).not.toContain('name="robots"');
    const admin = await (await serveFromKv(new Request("https://app.example/admin"), store())).text();
    expect(admin).toContain('<meta name="robots" content="noindex" />');
    const missing = await serveFromKv(new Request("https://app.example/nope"), store());
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain("<title>Page not found | InterviewMate AI</title>");
    // Each page has its own ETag, so a cached copy of one page is never reused for another,
    // and a 404 is never answered with "not modified".
    const home = await serveFromKv(new Request("https://app.example/"), store());
    const academyEtag = academy.headers.get("etag");
    expect(academyEtag).toBeTruthy();
    expect(home.headers.get("etag")).not.toBe(academyEtag);
    const again = await serveFromKv(new Request("https://app.example/nope", { headers: { "If-None-Match": missing.headers.get("etag")! } }), store());
    expect(again.status).toBe(404);
  });

  it("answers 404 for a missing file, and never serves internal keys", async () => {
    expect((await serveFromKv(new Request("https://app.example/assets/missing.js"), kv())).status).toBe(404);
    const store = kv();
    expect((await serveFromKv(new Request("https://app.example/__manifest"), store)).status).toBe(404);
    expect(store.reads).not.toContain("__manifest");
  });

  it("supports conditional requests and refuses writes", async () => {
    const first = await serveFromKv(new Request("https://app.example/"), kv());
    const etag = first.headers.get("etag")!;
    const again = await serveFromKv(new Request("https://app.example/", { headers: { "If-None-Match": etag } }), kv());
    expect(again.status).toBe(304);
    expect((await serveFromKv(new Request("https://app.example/", { method: "POST" }), kv())).status).toBe(405);
  });

  it("the worker uses KV when there is no static-assets binding", async () => {
    const response = await worker.fetch(new Request("https://app.example/"), { SITE_KV: kv() });
    expect(response.status).toBe(200);
  });
});

describe("Cloudflare KV upload helpers", () => {
  type KvModule = { parseHeadersFile(text: string): Record<string, string>; changedFiles(files: { key: string; sha: string }[], manifest: Record<string, string>): { key: string }[] };
  const loadKv = async () => (await import("../scripts/cloudflare-kv-deploy.mjs" as string)) as KvModule;

  it("reads the /* block of the generated _headers file", async () => {
    const { parseHeadersFile } = await loadKv();
    const { headersFileFromNetlifyToml } = await loadBuild();
    const parsed = parseHeadersFile(headersFileFromNetlifyToml(readFileSync(new URL("../netlify.toml", import.meta.url), "utf8")));
    expect(parsed["X-Frame-Options"]).toBe("DENY");
    expect(parsed["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    // Sound plays from the site's own files and from recordings made on this device (blob:), nothing else.
    expect(parsed["Content-Security-Policy"]).toContain("media-src 'self' blob:;");
    // Fonts are served from the site itself: no third-party font hosts are allowed.
    expect(parsed["Content-Security-Policy"]).toContain("font-src 'self';");
    expect(parsed["Content-Security-Policy"]).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    expect(parsed["Content-Security-Policy"]).toContain("script-src 'self';");
  });

  it("plays the phone audio unlock from a site file, which the policy allows (no data: audio)", () => {
    const tts = readFileSync(new URL("../src/live/tts.ts", import.meta.url), "utf8");
    expect(tts).not.toMatch(/data:audio/);
    expect(readFileSync(new URL("../public/voice/silent.wav", import.meta.url)).subarray(0, 4).toString()).toBe("RIFF");
  });

  it("uploads only new or changed files", async () => {
    const { changedFiles } = await loadKv();
    const files = [{ key: "index.html", sha: "b" }, { key: "assets/a.js", sha: "same" }, { key: "assets/new.js", sha: "n" }];
    expect(changedFiles(files, { "index.html": "a", "assets/a.js": "same" }).map((f) => f.key)).toEqual(["index.html", "assets/new.js"]);
  });
});
