// Streams a Gemini generation back to the browser as NDJSON events.
// The API key only ever exists here, on the server.

import type { ErrorCode, GenerateRequest, StreamEvent } from "../../shared/types";
import { STAGE_SCHEMAS } from "../../shared/schemas";
import { buildPrompt } from "./prompts";
import { settingsPlace } from "./hosting";

/** Minimal shape of the @google/genai client that we use (lets tests inject a fake). */
export interface GenAiLike {
  models: {
    generateContentStream(params: {
      model: string;
      contents: { role: string; parts: { text: string }[] }[];
      config: Record<string, unknown>;
    }): Promise<AsyncIterable<{ text?: string; candidates?: { finishReason?: string }[] }>>;
  };
}

/** Free-tier text models, best first. Override with the GEMINI_MODEL environment variable. */
// Checked against Google's model list on 2026-12-10: 3.8 Flash (newest Flash), 3.6 Flash (GA, replaces 3.5 Flash),
// 3.5 Flash-Lite (GA, fastest) and the "flash-latest" alias as a last resort if a fixed name is retired.
export const DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];

export function modelList(envModel?: string): string[] {
  const list = [...(envModel ? envModel.split(",").map((m) => m.trim()) : []), ...DEFAULT_MODELS];
  return [...new Set(list.filter((m) => /^[a-z0-9.\-]+$/i.test(m)))];
}

interface Mapped {
  code: ErrorCode;
  message: string;
  /** Whether trying the next model could help. */
  tryNext: boolean;
}

export function mapProviderError(err: unknown): Mapped {
  const status = typeof (err as { status?: unknown })?.status === "number" ? (err as { status: number }).status : 0;
  const msg = String((err as { message?: unknown })?.message ?? err ?? "").slice(0, 500);
  const lower = msg.toLowerCase();

  if (status === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      code: "rate_limited",
      message:
        "The AI provider's rate or usage limit has been reached. Please wait and try again later. The reset time depends on the model and your API project's quota settings.",
      tryNext: true,
    };
  }
  if (status === 401 || status === 403 || lower.includes("api key") || lower.includes("api_key")) {
    return {
      code: "not_configured",
      message: `The AI service rejected the server's API key. The site owner needs to check GEMINI_API_KEY in ${settingsPlace()}.`,
      tryNext: false,
    };
  }
  if (status === 404 || (status === 400 && lower.includes("model"))) {
    return { code: "provider_error", message: "The configured AI model is not available.", tryNext: true };
  }
  if (status >= 500 || lower.includes("overloaded") || lower.includes("unavailable")) {
    return { code: "provider_error", message: "The AI service is busy right now. Please try again in a moment.", tryNext: true };
  }
  if (lower.includes("abort")) {
    return { code: "timeout", message: "The AI took too long to respond. Please try again.", tryNext: false };
  }
  return { code: "provider_error", message: "The AI service returned an error. Please try again.", tryNext: false };
}

export interface StreamOptions {
  client: GenAiLike;
  models: string[];
  thinkingLevel?: string;
  timeoutMs?: number;
  log?: (msg: string) => void;
}

export function streamGeneration(req: GenerateRequest, opts: StreamOptions): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const { system, user } = buildPrompt(req);
  const log = opts.log ?? (() => {});
  const abort = new AbortController();
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  let ping: ReturnType<typeof setInterval> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    if (ping) clearInterval(ping);
    timer = undefined;
    ping = undefined;
  };

  const send = (event: StreamEvent) => {
    if (closed || !controllerRef) return;
    try {
      controllerRef.enqueue(enc.encode(JSON.stringify(event) + "\n"));
    } catch {
      closed = true;
      abort.abort();
      cleanup();
    }
  };

  const run = async () => {
    let lastError: Mapped | null = null;
    try {
      for (const model of opts.models) {
        if (abort.signal.aborted || closed) break;
        let sentChunk = false;
        try {
          const config: Record<string, unknown> = {
            systemInstruction: system,
            responseMimeType: "application/json",
            responseJsonSchema: STAGE_SCHEMAS[req.stage],
            maxOutputTokens: 8192,
            abortSignal: abort.signal,
          };
          if (opts.thinkingLevel) config.thinkingConfig = { thinkingLevel: opts.thinkingLevel.trim().toUpperCase() };

          const iter = await opts.client.models.generateContentStream({
            model,
            contents: [{ role: "user", parts: [{ text: user }] }],
            config,
          });
          send({ t: "start", model });

          let finish = "";
          for await (const chunk of iter) {
            if (abort.signal.aborted || closed) break;
            const text = chunk.text;
            if (text) {
              sentChunk = true;
              send({ t: "chunk", d: text });
            }
            const reason = chunk.candidates?.[0]?.finishReason;
            if (reason) finish = reason;
          }

          if (closed) return;
          if (abort.signal.aborted) {
            lastError = { code: "timeout", message: "The AI took too long to respond. Please try again.", tryNext: false };
            break;
          }
          if (finish === "SAFETY" || finish === "PROHIBITED_CONTENT" || finish === "BLOCKLIST") {
            send({ t: "error", code: "blocked", message: "The AI declined to process this content. Please review the materials and try again." });
          } else if (finish === "MAX_TOKENS") {
            send({ t: "error", code: "provider_error", message: "The AI response was cut off. Please try again." });
          } else if (!sentChunk) {
            send({ t: "error", code: "provider_error", message: "The AI returned an empty response. Please try again." });
          } else {
            send({ t: "done" });
          }
          return;
        } catch (err) {
          const mapped = abort.signal.aborted
            ? { code: "timeout" as const, message: "The AI took too long to respond. Please try again.", tryNext: false }
            : mapProviderError(err);
          // Never log the prompt, profile, transcript or model response.
          log(`model ${model} failed: ${mapped.code}`);
          lastError = mapped;
          if (closed || sentChunk || !mapped.tryNext || abort.signal.aborted) break;
        }
      }

      if (!closed) {
        const result = lastError ?? { code: "provider_error" as const, message: "The AI service is unavailable." };
        send({ t: "error", code: result.code, message: result.message });
      }
    } finally {
      cleanup();
      if (!closed && controllerRef) {
        closed = true;
        try {
          controllerRef.close();
        } catch {
          /* stream already closed */
        }
      }
    }
  };

  return new ReadableStream<Uint8Array>({
    start(controller) {
      controllerRef = controller;
      timer = setTimeout(() => abort.abort(), opts.timeoutMs ?? 55000);
      ping = setInterval(() => send({ t: "ping" }), 4000);
      // Do not return the generation promise from start(): that would delay the
      // stream's cancel algorithm until the upstream model request has finished.
      void run();
    },
    cancel() {
      closed = true;
      abort.abort();
      cleanup();
    },
  });
}
