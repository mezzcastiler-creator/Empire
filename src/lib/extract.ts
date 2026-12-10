// Extracts text from resumes entirely in the browser. Files are never uploaded.

import { LIMITS } from "../../shared/types";

export class ExtractError extends Error {}

const MAX_PDF_PAGES = 20;

export function fileKind(file: File): "pdf" | "docx" | "txt" | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  if (name.endsWith(".txt") || name.endsWith(".md") || file.type === "text/plain") return "txt";
  return null;
}

export function cleanExtracted(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdf(data: ArrayBuffer, onProgress?: ExtractProgressFn): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const task = pdfjs.getDocument({ data: new Uint8Array(data) });
  let doc;
  try {
    doc = await task.promise;
  } catch (err) {
    const name = (err as Error)?.name ?? "";
    if (name === "PasswordException") throw new ExtractError("This PDF is password-protected. Please remove the password or upload a DOCX/TXT version.");
    throw new ExtractError("This PDF couldn't be opened. It may be damaged. Try exporting it again, or upload a DOCX/TXT version.");
  }

  const pages: string[] = [];
  const count = Math.min(doc.numPages, MAX_PDF_PAGES);
  for (let p = 1; p <= count; p++) {
    onProgress?.({ stage: "extract", page: p, pages: count });
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    pages.push(joinPdfItems(content.items as PdfTextItem[]));
    page.cleanup();
  }
  await task.destroy();
  return pages.join("\n\n");
}

async function extractDocx(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  try {
    const result = await mammoth.extractRawText({ arrayBuffer: data });
    return docxLines(result.value);
  } catch {
    throw new ExtractError("This Word file couldn't be read. Make sure it is a .docx file (not the older .doc format).");
  }
}

/**
 * mammoth ends every paragraph with a blank line, so a Word resume looks like each line is its own block.
 * One paragraph becomes one line; an empty paragraph (a real gap in the document) stays a blank line.
 */
export function docxLines(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").replace(/\n\n/g, "\n");
}

/**
 * Checks the file's first bytes, not just its name: a PDF starts with "%PDF" (within its first 1 KB) and a
 * DOCX is a ZIP file ("PK"). A renamed photo or document gets a clear message instead of a vague failure.
 */
export interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
}

const CONNECTOR_END = /(,|\b(and|or|with|to|of|the|for|in|on|at|a|an|by|from))$/i;

/**
 * Joins PDF.js text items into lines. Many PDF makers draw bullet dots as shapes, so the dot is lost; a line that starts a
 * little to the right of the page's left edge and begins a new phrase is marked "• " so the resume parser still sees a bullet.
 */
export function joinPdfItems(items: PdfTextItem[]): string {
  const lines: { text: string; x: number | null }[] = [];
  let line = "";
  let lineX: number | null = null;
  let lastY: number | null = null;
  const push = () => {
    if (line.trim()) lines.push({ text: line, x: lineX });
    line = "";
    lineX = null;
  };
  for (const item of items) {
    if (typeof item.str !== "string") continue;
    const y = item.transform?.[5] ?? null;
    const x = item.transform?.[4] ?? null;
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 2 && line.trim()) push();
    if (!line.trim() && item.str.trim() && x !== null) lineX = x;
    line += (line && !line.endsWith(" ") && item.str && !item.str.startsWith(" ") ? " " : "") + item.str;
    if (item.hasEOL && line.trim()) push();
    if (y !== null) lastY = y;
  }
  push();
  const xs = lines.map((l) => l.x).filter((x): x is number => x !== null);
  const left = xs.length ? Math.min(...xs) : 0;
  let prevIndented = "";
  return lines
    .map(({ text, x }) => {
      const trimmed = text.trim();
      const indented = x !== null && x - left >= 8 && x - left <= 72;
      if (!indented) {
        prevIndented = "";
        return text;
      }
      const continues = /^[a-z(]/.test(trimmed) || CONNECTOR_END.test(prevIndented);
      prevIndented = trimmed;
      return continues || /^[•●▪◦‣∙·*➢➤►▶✓✔-]/.test(trimmed) ? text : `• ${trimmed}`;
    })
    .join("\n");
}

export function checkSignature(buffer: ArrayBuffer, kind: "pdf" | "docx"): void {
  const head = new Uint8Array(buffer.slice(0, 1024));
  if (kind === "pdf") {
    const text = String.fromCharCode(...head);
    if (!text.includes("%PDF")) throw new ExtractError("This file is named .pdf, but it isn't a PDF inside. It may be a renamed photo or document. Export your resume as a PDF again, or paste the text.");
  } else if (!(head[0] === 0x50 && head[1] === 0x4b)) {
    throw new ExtractError("This file is named .docx, but it isn't a Word document inside. Save it again from Word or Google Docs as .docx, or paste the text.");
  }
}

export interface ExtractedResume {
  text: string;
  fileName: string;
  kind: "pdf" | "docx" | "txt";
  truncated: boolean;
}

export interface ExtractProgress {
  stage: "read" | "extract" | "clean";
  page?: number;
  pages?: number;
}
export type ExtractProgressFn = (p: ExtractProgress) => void;

export async function extractResume(file: File, onProgress?: ExtractProgressFn): Promise<ExtractedResume> {
  const kind = fileKind(file);
  if (!kind) {
    if (file.name.toLowerCase().endsWith(".doc")) throw new ExtractError("Older .doc files aren't supported. Please save it as .docx or PDF first.");
    throw new ExtractError("Please upload a PDF, DOCX or TXT file.");
  }
  if (file.size > LIMITS.fileBytes) throw new ExtractError("That file is larger than 8 MB. Please upload a smaller version.");
  if (file.size === 0) throw new ExtractError("That file is empty.");

  onProgress?.({ stage: "read" });
  const buffer = kind === "txt" ? null : await file.arrayBuffer();
  if (buffer && kind !== "txt") checkSignature(buffer, kind);
  if (kind !== "pdf") onProgress?.({ stage: "extract" });
  const raw = kind === "txt" ? await file.text() : kind === "pdf" ? await extractPdf(buffer!, onProgress) : await extractDocx(buffer!);
  onProgress?.({ stage: "clean" });
  const text = cleanExtracted(raw);

  if (text.replace(/\s/g, "").length < 120) {
    throw new ExtractError(
      kind === "pdf"
        ? "Almost no text was found. This PDF is probably a scanned image. Please upload a text-based PDF or DOCX, or paste your resume text instead."
        : "Almost no text was found in this file. Please check it, or paste your resume text instead.",
    );
  }

  const truncated = text.length > LIMITS.resumeChars;
  return { text: text.slice(0, LIMITS.resumeChars), fileName: file.name, kind, truncated };
}
