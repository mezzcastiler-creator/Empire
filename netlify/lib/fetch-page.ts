// Reads a public web page (job posting, portfolio, personal site) and returns its readable text.
// It reports honestly when a page can't be read; it never pretends.

import type { FetchPageResponse } from "../../shared/types";
import { extractJobPosting, extractMetaDescription, extractTitle, htmlToText } from "./html";
import { assertPublicHost, parsePublicUrl } from "./safe-url";

const MAX_BYTES = 2_500_000;
const MAX_REDIRECTS = 4;
const UA = "Mozilla/5.0 (compatible; InterviewMateAI/1.0; +reads public job postings at the user's request)";

const LOGIN_HOSTS = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|x\.com|twitter\.com)$/i;

export interface FetchDeps {
  fetchImpl?: typeof fetch;
  checkHost?: (url: URL) => Promise<boolean>;
  timeoutMs?: number;
}

function fail(url: string, reason: NonNullable<FetchPageResponse["reason"]>, message: string): FetchPageResponse {
  return { ok: false, url, reason, message };
}

async function readCapped(res: Response): Promise<string | null> {
  if (!res.body) return await res.text();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(buf);
}

export async function fetchPage(input: string, kind: "job" | "profile", maxChars: number, deps: FetchDeps = {}): Promise<FetchPageResponse> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const checkHost = deps.checkHost ?? assertPublicHost;

  let url = parsePublicUrl(input);
  if (!url) return fail(input, "invalid_url", "Please enter a full public web address starting with https://");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 9000);
  const pasteHint = kind === "job" ? "Please copy the job description from the page and paste it instead." : "Please paste the relevant text from that page instead.";

  try {
    let res: Response | null = null;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      if (!(await checkHost(url))) {
        return fail(url.href, "blocked_host", "That address points to a private or unreachable network and can't be read.");
      }
      res = await fetchImpl(url.href, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5", "accept-language": "en;q=0.9" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        const next = parsePublicUrl(new URL(res.headers.get("location")!, url).href);
        if (!next) return fail(url.href, "blocked_host", "The page redirected to an address that can't be read.");
        url = next;
        continue;
      }
      break;
    }
    if (!res || (res.status >= 300 && res.status < 400)) {
      return fail(url.href, "http_error", `The page redirected too many times. ${pasteHint}`);
    }

    const loginWall = LOGIN_HOSTS.test(url.hostname) || /\/(login|signin|sign-in|authwall|checkpoint|uas\/login)/i.test(url.pathname);
    if (res.status === 999 || res.status === 401 || res.status === 403 || res.status === 429) {
      return fail(
        url.href,
        "login_required",
        `${url.hostname} blocked automated reading (status ${res.status}). This is common for LinkedIn and some job boards. ${pasteHint}`,
      );
    }
    if (!res.ok) return fail(url.href, "http_error", `The page returned an error (status ${res.status}). ${pasteHint}`);

    const type = (res.headers.get("content-type") ?? "").toLowerCase();
    if (type && !type.includes("html") && !type.includes("text/plain") && !type.includes("xml")) {
      return fail(url.href, "not_html", `That link is not a web page (${type.split(";")[0]}). ${pasteHint}`);
    }

    const body = await readCapped(res);
    if (body === null) return fail(url.href, "too_large", `That page is too large to read. ${pasteHint}`);

    const isHtml = !type.includes("text/plain");
    const title = isHtml ? extractTitle(body) : "";
    const structuredJob = isHtml && kind === "job" ? extractJobPosting(body) : null;
    let text: string;
    if (structuredJob) {
      text = structuredJob;
    } else if (isHtml) {
      const meta = extractMetaDescription(body);
      const main = body.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? body.match(/<article\b[\s\S]*?<\/article>/i)?.[0];
      const mainText = main ? htmlToText(main) : "";
      text = mainText.length > 400 ? mainText : htmlToText(body);
      if (meta && !text.includes(meta.slice(0, 60))) text = `${meta}\n\n${text}`;
    } else {
      text = body.trim();
    }

    const looksLikeLogin = /\b(sign in|log in|join now|create an account)\b/i.test(text.slice(0, 1500)) && text.length < 1500;
    if (loginWall && (looksLikeLogin || text.length < 600)) {
      return fail(url.href, "login_required", `${url.hostname} requires signing in, so its content can't be read automatically. ${pasteHint}`);
    }
    if (text.length < 200) {
      return fail(
        url.href,
        "too_little_text",
        `The page loaded but contained almost no readable text. It may need JavaScript or a sign-in to show its content. ${pasteHint}`,
      );
    }

    return { ok: true, url: url.href, title, text: text.slice(0, maxChars), structured: Boolean(structuredJob) };
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return fail(url.href, "timeout", `The page took too long to respond. ${pasteHint}`);
    if (LOGIN_HOSTS.test(url.hostname)) {
      return fail(url.href, "login_required", `${url.hostname} doesn't allow automated reading without signing in. ${pasteHint}`);
    }
    return fail(url.href, "network", `The page couldn't be reached. ${pasteHint}`);
  } finally {
    clearTimeout(timer);
  }
}
