// Each page address has its own title, description and canonical link; unknown addresses are "not found".
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOT_FOUND_META, PAGE_PATHS, normalizePath, pageMetaForPath, siteOriginFrom, withPageMeta } from "../shared/page-meta";
import { appPaths } from "../src/lib/routes";

const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const tag = (html: string, pattern: RegExp) => pattern.exec(html)?.[1];

describe("page details for each address", () => {
  it("covers exactly the addresses the app opens", () => {
    expect([...PAGE_PATHS].sort()).toEqual(appPaths().sort());
  });

  it("matches index.html for the home page", () => {
    const home = pageMetaForPath("/").meta;
    expect(tag(indexHtml, /<title>([^<]*)<\/title>/)).toBe(home.title);
    expect(tag(indexHtml, /<meta name="description" content="([^"]*)"/)).toBe(home.description);
    expect(tag(indexHtml, /<meta property="og:title" content="([^"]*)"/)).toBe(home.shareTitle);
    expect(tag(indexHtml, /<meta property="og:description" content="([^"]*)"/)).toBe(home.shareDescription);
    expect(tag(indexHtml, /<meta name="twitter:title" content="([^"]*)"/)).toBe(home.shareTitle);
    expect(withPageMeta(indexHtml, home, siteOriginFrom(indexHtml)!)).toBe(indexHtml);
  });

  it("gives every page a different title and description of a sensible length", () => {
    const pages = PAGE_PATHS.map((path) => pageMetaForPath(path).meta);
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
    for (const page of pages) {
      expect(page.title.length, page.path).toBeLessThanOrEqual(80);
      if (page.index) expect(page.description.length, page.path).toBeGreaterThanOrEqual(60);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
    }
  });

  it("reads addresses in their plain form, and anything else is not found", () => {
    expect(normalizePath("/academy/")).toBe("/academy");
    expect(normalizePath("/index.html")).toBe("/");
    expect(pageMetaForPath("/plans/")).toMatchObject({ found: true, meta: { id: "plans" } });
    expect(pageMetaForPath("/index.html")).toMatchObject({ found: true, meta: { id: "home" } });
    expect(pageMetaForPath("/academy/lesson-1")).toEqual({ found: false, meta: NOT_FOUND_META });
    expect(pageMetaForPath("/Academy")).toMatchObject({ found: false });
  });

  it("keeps private and session-only pages out of search results, and lists the rest in the sitemap", () => {
    for (const path of ["/admin", "/setup-check", "/interview"]) expect(pageMetaForPath(path).meta.index, path).toBe(false);
    expect(NOT_FOUND_META.index).toBe(false);
    const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
    const indexable = PAGE_PATHS.filter((path) => pageMetaForPath(path).meta.index).sort();
    expect(listed).toEqual(indexable);
    const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
    expect(robots).toContain("Disallow: /admin");
  });
});

describe("writing the page details into index.html", () => {
  const origin = siteOriginFrom(indexHtml)!;

  it("reads the site address from the canonical link", () => {
    expect(origin).toMatch(/^https:\/\/[^/]+$/);
    expect(siteOriginFrom("<title>x</title>")).toBeNull();
  });

  it("sets the title, description, canonical link and link-preview tags for the page", () => {
    const academy = pageMetaForPath("/academy").meta;
    const html = withPageMeta(indexHtml, academy, origin);
    expect(tag(html, /<title>([^<]*)<\/title>/)).toBe(academy.title);
    expect(tag(html, /<meta name="description" content="([^"]*)"/)).toBe(academy.description);
    expect(tag(html, /<link rel="canonical" href="([^"]*)"/)).toBe(`${origin}/academy`);
    expect(tag(html, /<meta property="og:url" content="([^"]*)"/)).toBe(`${origin}/academy`);
    expect(tag(html, /<meta property="og:title" content="([^"]*)"/)).toBe(academy.title);
    expect(tag(html, /<meta name="twitter:description" content="([^"]*)"/)).toBe(academy.description);
    expect(html).not.toContain('name="robots"');
    // Everything else in the file is unchanged.
    expect(html.replace(/<head>[\s\S]*<\/head>/, "")).toBe(indexHtml.replace(/<head>[\s\S]*<\/head>/, ""));
  });

  it("marks not-found and private pages noindex, once, with the home page as canonical", () => {
    const once = withPageMeta(indexHtml, NOT_FOUND_META, origin);
    const twice = withPageMeta(once, NOT_FOUND_META, origin);
    expect(twice.match(/name="robots"/g)).toHaveLength(1);
    expect(once).toContain('<meta name="robots" content="noindex" />');
    expect(tag(once, /<link rel="canonical" href="([^"]*)"/)).toBe(`${origin}/`);
    expect(withPageMeta(once, pageMetaForPath("/plans").meta, origin)).not.toContain('name="robots"');
  });

  it("escapes text so it cannot break out of a tag", () => {
    const html = withPageMeta(indexHtml, { id: "x", path: "/x", title: 'A "quoted" <b>title</b> & more', description: 'Say "hi" <script>', index: true }, origin);
    expect(html).toContain("<title>A &quot;quoted&quot; &lt;b&gt;title&lt;/b&gt; &amp; more</title>");
    expect(html).toContain('content="Say &quot;hi&quot; &lt;script&gt;"');
    expect(html).not.toContain("<script>\"");
  });
});
