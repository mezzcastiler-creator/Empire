// Page addresses for the single-page app, so the phone's Back button moves between screens
// instead of leaving the site, and main screens can be shared or bookmarked.
// Screens that need this visit's resume or profile share /interview: after a reload that data
// is gone (it is never saved), so /interview opens the setup step instead.

export type LegalDoc = "privacy" | "terms" | "refunds";

const PATHS: Record<string, string> = {
  landing: "/",
  academy: "/academy",
  tools: "/tools",
  coach: "/coach",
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

export function routeFromLocation(pathname: string, search = ""): { view: string; legal?: LegalDoc } {
  if (new URLSearchParams(search).has("setup-check")) return { view: "setup-check" };
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const [doc, p] of Object.entries(LEGAL_PATHS)) if (p === path) return { view: "legal", legal: doc as LegalDoc };
  if (path === "/interview") return { view: "resume" };
  for (const [view, p] of Object.entries(PATHS)) if (p === path && view !== "demo-live") return { view };
  return { view: "landing" };
}

/** Where Back may land: a screen whose data is gone falls back to the setup step. */
export function safeView(view: string, hasProfile: boolean): string {
  if (view === "extracting") return "review";
  if (NEEDS_PROFILE.has(view) && !hasProfile) return "resume";
  return view;
}
