// Title, description and search-engine rules for each page address. The Cloudflare worker writes these
// into the page head before it sends index.html (so search engines and link previews see the right page),
// and the app updates them as the visitor moves between screens. Unknown addresses get "Page not found"
// and HTTP 404, so search engines do not index them as copies of the home page.
//
// The home entry must match index.html (a test checks this).

export interface PageMeta {
  /** Short id, used in the ETag of the rewritten page. */
  id: string;
  /** Page address, without a trailing slash. Empty for "not found". */
  path: string;
  title: string;
  description: string;
  /** Link-preview title and text. Default: the title and description. */
  shareTitle?: string;
  shareDescription?: string;
  /** false: search engines must not index the page (private, session-only or not found). */
  index: boolean;
}

const SITE = "InterviewMate AI";

const PAGES: PageMeta[] = [
  {
    id: "home",
    path: "/",
    title: `${SITE} — Become a virtual assistant, from beginner to client-ready`,
    description: "Learn virtual assistant skills from the beginning, practise real workflows, build a portfolio, and prepare for your first client interview.",
    shareTitle: `${SITE} — From beginner to client-ready`,
    shareDescription: "Learn one VA service step by step, build honest practice proof, and rehearse your first client call. Free to start.",
    index: true,
  },
  {
    id: "academy",
    path: "/academy",
    title: `VA Academy: learn virtual assistant skills | ${SITE}`,
    description: "Practical, role-specific training for virtual assistants. Learn the workflow, practise the task, and leave with a template you can use.",
    index: true,
  },
  {
    id: "tools",
    path: "/tools",
    title: `Free career tools for new virtual assistants | ${SITE}`,
    description: "Niche finder, skills check, portfolio builder, application tracker, job scam checker and more. Free, and saved only on your device.",
    index: true,
  },
  {
    id: "coach",
    path: "/coach",
    title: `Interview Coach: practise remote job interviews | ${SITE}`,
    description: "Answer real interview questions for remote jobs. The coach reads your answer and explains what worked, what to fix, and how, in simple words.",
    index: true,
  },
  {
    id: "goals",
    path: "/goals",
    title: `Job goals: prepare for one job at a time | ${SITE}`,
    description: "Save a job post and your resume, see which skills the job asks for, practise its likely interview questions and track your preparation. Saved on your device.",
    index: true,
  },
  {
    id: "journey",
    path: "/journey",
    title: `My VA career journey: readiness and history | ${SITE}`,
    description: "See your skills, lessons, practice projects, portfolio, interview practice and applications in one place, with a personal plan for what to do next.",
    index: true,
  },
  {
    id: "plans",
    path: "/plans",
    title: `Plans and pricing: start free, go Pro | ${SITE}`,
    description: "Free lets you learn the basics and use every career tool. Pro opens the full library, every practice set and the live interview copilot.",
    index: true,
  },
  {
    id: "demo",
    path: "/demo",
    title: `Interview simulator: practise a real-feeling call | ${SITE}`,
    description: "The interviewer asks each question out loud. Answer out loud or by typing, with simple English lines on screen and friendly feedback after each answer.",
    index: true,
  },
  {
    id: "mictest",
    path: "/mic-test",
    title: `Microphone check before your interview | ${SITE}`,
    description: "Check your microphone, browser speech recognition, question detection and answer suggestions, step by step, before your interview.",
    index: true,
  },
  {
    id: "resume",
    path: "/interview-setup",
    title: `Interview setup: practise with your own resume | ${SITE}`,
    description: "Upload your resume and practise interview questions about your own roles and results. The file is read on your device and never uploaded.",
    index: true,
  },
  {
    id: "interview",
    path: "/interview",
    title: `Your interview practice | ${SITE}`,
    description: "Your interview practice for this visit. After a reload, start again from the interview setup.",
    index: false,
  },
  {
    id: "privacy",
    path: "/privacy",
    title: `Privacy policy | ${SITE}`,
    description: "What InterviewMate AI collects, why, who receives it, and the choices you have. Written in plain words.",
    index: true,
  },
  {
    id: "terms",
    path: "/terms",
    title: `Terms of use | ${SITE}`,
    description: "The rules for using InterviewMate AI, its free plan and Pro membership. Written in plain words.",
    index: true,
  },
  {
    id: "refunds",
    path: "/refunds",
    title: `Refund policy | ${SITE}`,
    description: "When and how you can get a refund for a Pro membership payment. Written in plain words.",
    index: true,
  },
  {
    id: "setup",
    path: "/setup-check",
    title: `Owner setup check | ${SITE}`,
    description: "For the site owner: checks that sign-in, payments and AI are set up.",
    index: false,
  },
  {
    id: "admin",
    path: "/admin",
    title: `Review payments | ${SITE}`,
    description: "For the site owner: review and approve QR payments.",
    index: false,
  },
];

export const NOT_FOUND_META: PageMeta = {
  id: "notfound",
  path: "",
  title: `Page not found | ${SITE}`,
  description: "This page does not exist. Go to the InterviewMate AI home page, the VA Academy or the plans.",
  index: false,
};

const BY_PATH = new Map(PAGES.map((page) => [page.path, page]));

/** Every page address the site answers with 200. */
export const PAGE_PATHS: readonly string[] = PAGES.map((page) => page.path);

/** Page address in its plain form: no trailing slash, and /index.html is the home page. */
export function normalizePath(pathname: string): string {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path === "/index.html" ? "/" : path;
}

/** The page for an address, or "not found" (found: false). */
export function pageMetaForPath(pathname: string): { meta: PageMeta; found: boolean } {
  const page = BY_PATH.get(normalizePath(pathname));
  return page ? { meta: page, found: true } : { meta: NOT_FOUND_META, found: false };
}

const escapeAttr = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The site address the canonical link in index.html points to, e.g. https://example.com. */
export function siteOriginFrom(html: string): string | null {
  const href = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
  if (!href) return null;
  try { return new URL(href).origin; } catch { return null; }
}

/**
 * index.html with this page's title, description, canonical address, link-preview tags and robots rule.
 * Tags that are not in the file are left out; nothing else changes.
 */
export function withPageMeta(html: string, meta: PageMeta, origin: string): string {
  const title = escapeAttr(meta.title);
  const description = escapeAttr(meta.description);
  const shareTitle = escapeAttr(meta.shareTitle ?? meta.title);
  const shareDescription = escapeAttr(meta.shareDescription ?? meta.description);
  // Not-found pages have no address of their own: their canonical is the home page.
  const url = escapeAttr(`${origin}${meta.path && meta.path !== "/" ? meta.path : "/"}`);
  const setContent = (source: string, attr: "name" | "property", key: string, value: string) =>
    source.replace(new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), `$1${value}$2`);
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  out = setContent(out, "name", "description", description);
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  out = setContent(out, "property", "og:url", url);
  out = setContent(out, "property", "og:title", shareTitle);
  out = setContent(out, "property", "og:description", shareDescription);
  out = setContent(out, "name", "twitter:title", shareTitle);
  out = setContent(out, "name", "twitter:description", shareDescription);
  out = out.replace(/\s*<meta name="robots" content="[^"]*" \/>/, "");
  if (!meta.index) out = out.replace(/<title>/, `<meta name="robots" content="noindex" />\n    <title>`);
  return out;
}
