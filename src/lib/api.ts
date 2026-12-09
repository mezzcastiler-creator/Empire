// Browser-side client for the Netlify functions.

import type { CopilotRequest, CopilotSuggestion, ErrorCode, FetchPageResponse, GenerateRequest, StreamEvent } from "../../shared/types";
import { parseModelJson } from "../../shared/validate";
import { readSession } from "./auth";

/** Preview build (VITE_PREVIEW=1): no server. Extraction and redaction are real; AI steps show a labelled sample. */
export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";

function accountHeaders(): Record<string, string> {
  const session = readSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export class AppError extends Error {
  constructor(message: string, public code: ErrorCode | "network" | "parse" = "provider_error") {
    super(message);
  }
}

export async function fetchPage(url: string, kind: "job" | "profile"): Promise<FetchPageResponse> {
  if (PREVIEW) {
    await new Promise((r) => setTimeout(r, 500));
    return { ok: false, url, reason: "network", message: "Link reading needs the deployed Netlify server, so it's off in this preview. Please paste the text instead." };
  }
  try {
    const res = await fetch("/api/fetch-page", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url, kind }),
    });
    const data = (await res.json().catch(() => null)) as FetchPageResponse | null;
    if (data && typeof data.ok === "boolean") return data;
    return { ok: false, url, reason: "network", message: "The link reader is unavailable right now. Please paste the text instead." };
  } catch {
    return { ok: false, url, reason: "network", message: "Couldn't reach the link reader. Check your connection, or paste the text instead." };
  }
}

export interface GenerateOptions {
  signal?: AbortSignal;
  onProgress?: (receivedChars: number) => void;
}

/** Calls /api/generate, reads the NDJSON stream and returns the parsed JSON. */
export async function generate<T>(req: GenerateRequest, normalize: (raw: unknown) => T, opts: GenerateOptions = {}): Promise<T> {
  if (PREVIEW) {
    const { SAMPLE } = await import("../preview/sample");
    const total = JSON.stringify(SAMPLE[req.stage]).length;
    for (let n = 0; n < total; n += 400) {
      if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      await new Promise((r) => setTimeout(r, 90));
      opts.onProgress?.(n);
    }
    return normalize(SAMPLE[req.stage]);
  }
  let res: Response;
  try {
    res = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json", ...accountHeaders() },
      body: JSON.stringify(req),
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new AppError("Couldn't reach the server. Please check your internet connection and try again.", "network");
  }

  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => null)) as { error?: string; code?: ErrorCode } | null;
    const fallback =
      res.status === 404
        ? "The AI endpoint wasn't found. If you're running the site without Netlify Functions, deploy it to Netlify first."
        : `The server returned an error (${res.status}).`;
    throw new AppError(data?.error ?? fallback, data?.code ?? "provider_error");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let output = "";
  let finished = false;

  const handle = (line: string) => {
    if (!line.trim()) return;
    let ev: StreamEvent;
    try {
      ev = JSON.parse(line) as StreamEvent;
    } catch {
      return;
    }
    if (ev.t === "chunk") {
      output += ev.d;
      opts.onProgress?.(output.length);
    } else if (ev.t === "error") {
      throw new AppError(ev.message, ev.code);
    } else if (ev.t === "done") {
      finished = true;
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 1);
        handle(line);
      }
    }
    handle(buffer);
  } catch (err) {
    if (err instanceof AppError || (err as Error)?.name === "AbortError") throw err;
    throw new AppError("The connection was interrupted. Please try again.", "network");
  }

  if (!finished) throw new AppError("The response ended early. This usually means the server timed out. Please try again.", "timeout");

  try {
    return normalize(parseModelJson(output));
  } catch {
    throw new AppError("The AI returned an unreadable response. Please try again.", "parse");
  }
}

export interface ServiceStatus {
  aiConfigured: boolean;
  tier: "free" | "paid";
}

export async function getStatus(): Promise<ServiceStatus | null> {
  if (PREVIEW) return { aiConfigured: true, tier: "free" };
  try {
    const res = await fetch("/api/status");
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return null;
    return (await res.json()) as ServiceStatus;
  } catch {
    return null;
  }
}

/** Live copilot: one short, evidence-checked answer. */
export async function suggest(req: CopilotRequest, signal?: AbortSignal): Promise<CopilotSuggestion> {
  if (PREVIEW) {
    await new Promise((r) => setTimeout(r, 700));
    throw new AppError("The AI isn't connected in this preview. Deploy the site with your Gemini key to get real answers.", "not_configured");
  }
  let res: Response;
  try {
    res = await fetch("/api/copilot-suggest", {
      method: "POST",
      headers: { "content-type": "application/json", ...accountHeaders() },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new AppError("Couldn't reach the server. Check your connection.", "network");
  }
  const data = (await res.json().catch(() => null)) as { suggestion?: CopilotSuggestion; error?: string; code?: ErrorCode } | null;
  if (!res.ok || !data?.suggestion) {
    const fallback = res.status === 404 ? "The AI endpoint wasn't found. Deploy the site to Netlify first." : `The server returned an error (${res.status}).`;
    throw new AppError(data?.error ?? fallback, data?.code ?? (res.status === 404 ? "not_configured" : "provider_error"));
  }
  return data.suggestion;
}
