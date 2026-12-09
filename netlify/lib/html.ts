// Dependency-free HTML → readable text conversion, with special handling for
// schema.org JobPosting data that most job boards embed in their pages.

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", bull: "•", middot: "·",
  copy: "©", reg: "®", trade: "™", eacute: "é", ntilde: "ñ", Ntilde: "Ñ",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code] ?? m;
  });
}

/** Convert an HTML fragment to plain text that keeps paragraph and list structure. */
export function htmlToText(html: string): string {
  let h = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe|nav|footer|form|select|button)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<head\b[\s\S]*?<\/head>/gi, " ");
  h = h
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|li|ul|ol|h[1-6]|tr|table|header|main|aside|dd|dt|blockquote)>/gi, "\n")
    .replace(/<(h[1-6])\b[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ");
  const text = decodeEntities(h);
  return tidy(text);
}

export function tidy(text: string): string {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const raw of text.split(/\n/)) {
    const line = raw.replace(/[ \t ​]+/g, " ").trim();
    if (!line) {
      if (lines.length && lines[lines.length - 1] !== "") lines.push("");
      continue;
    }
    // Drop repeated boilerplate lines (menus, cookie banners repeated across the page).
    const key = line.toLowerCase();
    if (line.length < 120 && seen.has(key)) continue;
    seen.add(key);
    lines.push(line);
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function extractTitle(html: string): string {
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]*content=["']([^"']+)["']/i)
    ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:title["']/i);
  const t = og?.[1] ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  return decodeEntities(t).replace(/\s+/g, " ").trim().slice(0, 200);
}

export function extractMetaDescription(html: string): string {
  const m = html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*content=["']([^"']+)["']/i);
  return m ? decodeEntities(m[1]).trim().slice(0, 600) : "";
}

type Json = Record<string, unknown>;

function findJobPosting(node: unknown, depth = 0): Json | null {
  if (!node || depth > 6) return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findJobPosting(n, depth + 1);
      if (f) return f;
    }
    return null;
  }
  if (typeof node === "object") {
    const o = node as Json;
    const type = o["@type"];
    if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return o;
    if (o["@graph"]) return findJobPosting(o["@graph"], depth + 1);
  }
  return null;
}

const plain = (v: unknown): string => {
  if (typeof v === "string") return /<[a-z][\s\S]*>/i.test(v) ? htmlToText(v) : decodeEntities(v).trim();
  if (Array.isArray(v)) return v.map(plain).filter(Boolean).join(", ");
  if (v && typeof v === "object") {
    const o = v as Json;
    if (typeof o.name === "string") return o.name;
    const addr = o.address as Json | undefined;
    if (addr) return [addr.addressLocality, addr.addressRegion, addr.addressCountry].map(plain).filter(Boolean).join(", ");
  }
  return "";
};

/** Returns readable text built from an embedded schema.org JobPosting, if present. */
export function extractJobPosting(html: string): string | null {
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const b of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(b[1].trim());
    } catch {
      continue;
    }
    const jp = findJobPosting(data);
    if (!jp) continue;
    const rows: [string, unknown][] = [
      ["Job title", jp.title],
      ["Company", jp.hiringOrganization],
      ["Location", jp.jobLocation],
      ["Remote", jp.jobLocationType],
      ["Employment type", jp.employmentType],
      ["Date posted", jp.datePosted],
      ["Experience", jp.experienceRequirements],
      ["Education", jp.educationRequirements],
      ["Skills", jp.skills],
      ["Qualifications", jp.qualifications],
      ["Responsibilities", jp.responsibilities],
      ["Description", jp.description],
    ];
    const text = rows
      .map(([k, v]) => [k, plain(v)] as const)
      .filter(([, v]) => v)
      .map(([k, v]) => (v.length > 120 ? `${k}:\n${v}` : `${k}: ${v}`))
      .join("\n\n");
    if (text.length > 100) return text;
  }
  return null;
}
