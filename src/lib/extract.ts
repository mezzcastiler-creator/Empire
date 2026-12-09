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
    let line = "";
    let lastY: number | null = null;
    const lines: string[] = [];
    for (const item of content.items as { str?: string; hasEOL?: boolean; transform?: number[] }[]) {
      if (typeof item.str !== "string") continue;
      const y = item.transform?.[5] ?? null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2 && line.trim()) {
        lines.push(line);
        line = "";
      }
      line += (line && !line.endsWith(" ") && item.str && !item.str.startsWith(" ") ? " " : "") + item.str;
      if (item.hasEOL && line.trim()) {
        lines.push(line);
        line = "";
      }
      if (y !== null) lastY = y;
    }
    if (line.trim()) lines.push(line);
    pages.push(lines.join("\n"));
    page.cleanup();
  }
  await task.destroy();
  return pages.join("\n\n");
}

async function extractDocx(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  try {
    const result = await mammoth.extractRawText({ arrayBuffer: data });
    return result.value;
  } catch {
    throw new ExtractError("This Word file couldn't be read. Make sure it is a .docx file (not the older .doc format).");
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
