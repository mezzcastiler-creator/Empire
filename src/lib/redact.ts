// Removes personal identifiers before any text leaves the browser.
// The AI doesn't need contact details, IDs or personal data to coach an interview.

export interface RedactionCounts {
  email: number;
  phone: number;
  id: number;
  link: number;
  handle: number;
  personal: number;
  address: number;
  name: number;
}

export interface RedactionResult {
  text: string;
  counts: RedactionCounts;
}

const empty = (): RedactionCounts => ({ email: 0, phone: 0, id: 0, link: 0, handle: 0, personal: 0, address: 0, name: 0 });

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Guess the candidate's name from the top of a resume (first short line of 2–4 capitalised words). */
export function guessName(resume: string): string {
  const lines = resume.split(/\n/).map((l) => l.trim()).filter(Boolean).slice(0, 6);
  for (const line of lines) {
    if (line.length > 50 || /\d|@|https?:|resume|curriculum|vitae|\|/i.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-ZÑ][A-Za-zÑñ.'-]*$/.test(w) || /^[A-ZÑ.'-]+$/.test(w))) {
      return line
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length > 2 ? w[0] + w.slice(1).toLowerCase() : w))
        .join(" ");
    }
  }
  return "";
}

const PERSONAL_LABELS =
  /^([ \t•\-]*)(date of birth|birth ?date|birthday|place of birth|birth ?place|age|civil status|marital status|religion|height|weight|sex|gender|nationality|citizenship|father'?s name|mother'?s name|spouse|sss(?: no\.?| number)?|tin(?: no\.?| number)?|pag-?ibig(?: no\.?)?|phil-?health(?: no\.?)?|passport(?: no\.?| number)?|umid|national id|philsys)(\s*[:\-–]\s*)(.+)$/gim;

const ADDRESS_LABEL = /^([ \t•\-]*)((?:home |permanent |present |current |mailing )?address)(\s*[:\-–]\s*)(.+)$/gim;
const ADDRESS_LINE = /^.*\b(?:brgy\.?|barangay|purok|blk\.?\s*\d|block\s+\d|lot\s+\d+|phase\s+\d|subd\.?|subdivision|\d+\s+[a-z]+\s+(?:street|st\.|avenue|ave\.|road|rd\.))\b.*$/gim;

export function redact(input: string, opts: { name?: string; keepLinks?: boolean } = {}): RedactionResult {
  const counts = empty();
  let t = input;

  t = t.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => {
    counts.email++;
    return "[EMAIL]";
  });

  if (!opts.keepLinks) {
    t = t.replace(/\b(?:https?:\/\/|www\.)[^\s<>()"]+|\b(?:linkedin\.com\/in|github\.com|facebook\.com|instagram\.com|t\.me|x\.com|twitter\.com)\/[^\s<>()"]+/gi, () => {
      counts.link++;
      return "[LINK]";
    });
  }

  t = t.replace(/(^|[\s(:,])@([A-Za-z0-9_]{3,30})\b/g, (_m, pre: string) => {
    counts.handle++;
    return `${pre}[HANDLE]`;
  });

  t = t.replace(PERSONAL_LABELS, (_m, lead: string, label: string, sep: string) => {
    counts.personal++;
    return `${lead}${label}${sep}[REDACTED]`;
  });

  t = t.replace(ADDRESS_LABEL, (_m, lead: string, label: string, sep: string) => {
    counts.address++;
    return `${lead}${label}${sep}[ADDRESS]`;
  });
  t = t.replace(ADDRESS_LINE, (line) => {
    if (line.includes("[ADDRESS]") || line.length > 160) return line;
    counts.address++;
    return "[ADDRESS]";
  });

  // Long digit sequences: phone numbers and government / account IDs.
  t = t.replace(/(?:\+\d{1,3}[ \t.-]?)?(?:\(\d{1,4}\)[ \t.-]?)?\d[\d \t.-]{7,20}\d/g, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 16) return m;
    // Leave year ranges like "2018 - 2021 2022" alone.
    if (/^(?:(?:19|20)\d{2}[\s.-]*)+$/.test(m.trim())) return m;
    if (/^\+|^0?9\d{9}$|^639\d{9}$|^\(/.test(m.trim()) || /^0?9/.test(digits)) {
      counts.phone++;
      return "[PHONE]";
    }
    counts.id++;
    return "[ID]";
  });

  const name = (opts.name ?? "").trim();
  if (name.length >= 4) {
    const parts = name.split(/\s+/).filter((p) => p.length > 1);
    const variants = new Set<string>([name]);
    if (parts.length >= 2) {
      variants.add(`${parts[0]} ${parts[parts.length - 1]}`);
      variants.add(`${parts[parts.length - 1]}, ${parts[0]}`);
    }
    for (const v of [...variants].sort((a, b) => b.length - a.length)) {
      const re = new RegExp(escapeRe(v).replace(/\s+/g, "\\s+"), "gi");
      t = t.replace(re, () => {
        counts.name++;
        return "[NAME]";
      });
    }
  }

  return { text: t, counts };
}

export function totalRedactions(c: RedactionCounts): number {
  return Object.values(c).reduce((a, b) => a + b, 0);
}

export function describeRedactions(c: RedactionCounts): string[] {
  const out: string[] = [];
  const add = (n: number, one: string, many: string) => n && out.push(`${n} ${n === 1 ? one : many}`);
  add(c.name, "name mention", "name mentions");
  add(c.email, "email", "emails");
  add(c.phone, "phone number", "phone numbers");
  add(c.address, "address", "addresses");
  add(c.id, "ID number", "ID numbers");
  add(c.personal, "personal detail", "personal details");
  add(c.link, "link", "links");
  add(c.handle, "social handle", "social handles");
  return out;
}

export function mergeCounts(a: RedactionCounts, b: RedactionCounts): RedactionCounts {
  const out = empty();
  for (const k of Object.keys(out) as (keyof RedactionCounts)[]) out[k] = a[k] + b[k];
  return out;
}
