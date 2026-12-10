// Keeps the browser tab title, description, canonical link and robots rule in step with the screen.
// The server already sends the right tags for the first address; this updates them as the visitor
// moves between screens without reloading.

import { pageMetaForPath, type PageMeta } from "../../shared/page-meta";
import { pathFor, type LegalDoc } from "./routes";

let origin: string | null = null;

function setMeta(selector: string, value: string) {
  document.head.querySelector(selector)?.setAttribute("content", value);
}

export function applyPageMeta(meta: PageMeta, doc: Document = document) {
  const canonical = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (origin === null && canonical) {
    try { origin = new URL(canonical.href).origin; } catch { origin = window.location.origin; }
  }
  const url = `${origin ?? window.location.origin}${meta.path && meta.path !== "/" ? meta.path : "/"}`;
  doc.title = meta.title;
  setMeta('meta[name="description"]', meta.description);
  canonical?.setAttribute("href", url);
  setMeta('meta[property="og:url"]', url);
  setMeta('meta[property="og:title"]', meta.shareTitle ?? meta.title);
  setMeta('meta[property="og:description"]', meta.shareDescription ?? meta.description);
  setMeta('meta[name="twitter:title"]', meta.shareTitle ?? meta.title);
  setMeta('meta[name="twitter:description"]', meta.shareDescription ?? meta.description);
  let robots = doc.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (meta.index) robots?.remove();
  else {
    if (!robots) {
      robots = doc.createElement("meta");
      robots.name = "robots";
      doc.head.appendChild(robots);
    }
    robots.content = "noindex";
  }
}

/** The page details for a screen. "notfound" keeps the address the visitor typed. */
export function pageMetaForView(view: string, legal: LegalDoc, currentPath: string): PageMeta {
  return pageMetaForPath(view === "notfound" ? currentPath : pathFor(view, legal)).meta;
}
