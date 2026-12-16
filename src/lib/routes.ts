// Page addresses for the single-page app, so the phone's Back button moves between screens
// instead of leaving the site, and main screens can be shared or bookmarked.
// Screens that need this visit's resume or profile share /interview: after a reload that data
// is gone (it is never saved), so /interview opens the setup step instead.

import { normalizePath } from "../../shared/page-meta";

export type LegalDoc = "privacy" | "terms" | "refunds";

const PATHS: Record<string, string> = {
  landing: "/",
  academy: "/academy",
  tools: "/tools",
  coach: "/coach",
  goals: "/goals",
  journey: "/journey",
  plans: "/plans",
  mictest: "/mic-test",
  demo: "/demo",
  "demo-live": "/demo",
  "setup-check": "/setup-check",
  admin: "/admin",
  resume: "/interview-setup",
};

const LEGAL_PATHS: Record<LegalDoc, string> = { privacy: "/privacy", terms: "/terms", refunds: "/refunds" };

/** Screens that only work with the profile built during this visit. */
export const NEEDS_PROFILE = new Set(["profile", "hub", "live", "practice", "prep", "resume-demo"]);

export function pathFor(view: string, legal: LegalDoc = "privacy"): string {
  if (view === "legal") return LEGAL_PATHS[legal];
  return PATHS[view] ?? "/interview";
}

/** The screen for an address. An address that is not a page opens "notfound" (the server answers it with 404). */
export function routeFromLocation(pathname: string, search = ""): { view: string; legal?: LegalDoc } {
  if (new URLSearchParams(search).has("setup-check")) return { view: "setup-check" };
  const path = normalizePath(pathname);
  for (const [doc, p] of Object.entries(LEGAL_PATHS)) if (p === path) return { view: "legal", legal: doc as LegalDoc };
  if (path === "/interview") return { view: "resume" };
  for (const [view, p] of Object.entries(PATHS)) if (p === path && view !== "demo-live") return { view };
  return { view: "notfound" };
}

/** Every address that opens a screen: the same list the server answers with 200 (a test checks this). */
export function appPaths(): string[] {
  return [...new Set([...Object.values(PATHS), ...Object.values(LEGAL_PATHS), "/interview"])];
}

/** Where Back may land: a screen whose data is gone falls back to the setup step. */
export function safeView(view: string, hasProfile: boolean): string {
  if (view === "extracting") return "review";
  if (NEEDS_PROFILE.has(view) && !hasProfile) return "resume";
  return view;
}
