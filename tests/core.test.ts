import { describe, expect, it } from "vitest";
import { guessName, redact } from "../src/lib/redact";
import { extractJobPosting, htmlToText } from "../netlify/lib/html";
import { isPrivateIp, parsePublicUrl } from "../netlify/lib/safe-url";
import { isSameOrigin, validateGenerateRequest } from "../netlify/lib/guard";
import { fetchPage } from "../netlify/lib/fetch-page";
import { modelList, streamGeneration, type GenAiLike } from "../netlify/lib/gemini";
import { normalizeQuestions, parseModelJson } from "../shared/validate";
import type { StreamEvent } from "../shared/types";

const RESUME = `JUAN DELA CRUZ
Community Manager
Email: juan.delacruz@example.com | Phone: +63 917 123 4567 | linkedin.com/in/juandc
Address: Blk 5 Lot 12, Brgy. San Isidro, Quezon City
Date of Birth: January 1, 1995
SSS No.: 34-1234567-8

EXPERIENCE
Community Manager, Example Network (2018 - 2021)
- Grew Telegram community and moderated daily
Contact me on Telegram @juandc06 or call 09171234567.
Education: BS Business Administration, 2013-2015`;

describe("redaction", () => {
  it("guesses the name from the top line", () => {
    expect(guessName(RESUME)).toBe("Juan Dela Cruz");
  });

  it("masks identifiers but keeps career facts and years", () => {
    const { text, counts } = redact(RESUME, { name: "Juan Dela Cruz" });
    expect(text).not.toMatch(/juan\.delacruz@/);
    expect(text).not.toMatch(/917 123 4567/);
    expect(text).not.toMatch(/09171234567/);
    expect(text).not.toMatch(/34-1234567-8/);
    expect(text).not.toMatch(/January 1, 1995/);
    expect(text).not.toMatch(/San Isidro/);
    expect(text).not.toMatch(/@juandc06/);
    expect(text).not.toMatch(/linkedin\.com\/in/);
    expect(text).not.toMatch(/JUAN DELA CRUZ/i);
    expect(text).toContain("Community Manager, Example Network (2018 - 2021)");
    expect(text).toContain("2013-2015");
    expect(counts.email).toBe(1);
    expect(counts.phone).toBe(2);
    expect(counts.name).toBeGreaterThan(0);
  });

  it("does not treat a list of years as a phone number", () => {
    expect(redact("Projects: 2019 2020 2021 2022").text).toBe("Projects: 2019 2020 2021 2022");
  });
});

describe("html extraction", () => {
  it("prefers structured JobPosting data", () => {
    const html = `<html><head><script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [{ "@type": "JobPosting", title: "Community Manager", hiringOrganization: { name: "Acme" }, description: "<p>Lead our <b>Discord</b> community.</p><ul><li>Moderate</li><li>Report</li></ul>" }],
    })}</script></head><body>menu</body></html>`;
    const text = extractJobPosting(html)!;
    expect(text).toContain("Job title: Community Manager");
    expect(text).toContain("Company: Acme");
    expect(text).toContain("• Moderate");
  });

  it("strips scripts, nav and entities", () => {
    const t = htmlToText("<nav>Home</nav><script>x()</script><h1>Role &amp; Duties</h1><p>Do&nbsp;things</p>");
    expect(t).toBe("Role & Duties\nDo things");
  });
});

describe("url safety", () => {
  it("rejects private and odd URLs", () => {
    expect(parsePublicUrl("http://localhost/a")).toBeNull();
    expect(parsePublicUrl("file:///etc/passwd")).toBeNull();
    expect(parsePublicUrl("https://user:pw@example.com")).toBeNull();
    expect(parsePublicUrl("https://example.com:8080")).toBeNull();
    expect(parsePublicUrl("https://jobs.example.com/x")?.hostname).toBe("jobs.example.com");
  });
  it("classifies IPs", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "172.20.0.1", "::1", "fd00::1", "::ffff:127.0.0.1", "0.0.0.0"]) {
      expect(isPrivateIp(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "104.16.1.1", "2606:4700::1111"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
});

describe("fetchPage", () => {
  const html = (body: string, status = 200, headers: Record<string, string> = {}) =>
    new Response(body, { status, headers: { "content-type": "text/html", ...headers } });

  it("reads a public page", async () => {
    const page = `<html><title>Ops Lead</title><main><h1>Ops Lead</h1><p>${"Responsibilities include planning and reporting. ".repeat(20)}</p></main></html>`;
    const r = await fetchPage("https://jobs.example.com/1", "job", 20000, { fetchImpl: async () => html(page), checkHost: async () => true });
    expect(r.ok).toBe(true);
    expect(r.title).toBe("Ops Lead");
    expect(r.text).toContain("Responsibilities include planning");
  });

  it("reports LinkedIn blocks honestly", async () => {
    const r = await fetchPage("https://www.linkedin.com/in/someone", "profile", 12000, { fetchImpl: async () => html("", 403), checkHost: async () => true });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("login_required");
    expect(r.message).toMatch(/paste/i);
  });

  it("treats LinkedIn's non-standard 999 response as a login wall", async () => {
    const r = await fetchPage("https://www.linkedin.com/in/someone", "profile", 12000, {
      fetchImpl: async () => {
        throw new TypeError("invalid status 999");
      },
      checkHost: async () => true,
    });
    expect(r.reason).toBe("login_required");
  });

  it("blocks redirects into private networks", async () => {
    const r = await fetchPage("https://evil.example.com", "job", 20000, {
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/admin" } }),
      checkHost: async (u) => u.hostname !== "127.0.0.1",
    });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("blocked_host");
  });

  it("flags JavaScript-only pages", async () => {
    const r = await fetchPage("https://app.example.com/job", "job", 20000, { fetchImpl: async () => html("<div id=root></div>"), checkHost: async () => true });
    expect(r.reason).toBe("too_little_text");
  });
});


describe("same-origin request guard", () => {
  it("accepts the exact request origin", () => {
    const req = new Request("https://interviewmate.example/api/generate", { method: "POST", headers: { origin: "https://interviewmate.example" } });
    expect(isSameOrigin(req)).toBe(true);
  });
  it("rejects a different origin", () => {
    const req = new Request("https://interviewmate.example/api/generate", { method: "POST", headers: { origin: "https://attacker.example" } });
    expect(isSameOrigin(req)).toBe(false);
  });
  it("requires same-origin fetch metadata when Origin is absent", () => {
    const safe = new Request("https://interviewmate.example/api/generate", { method: "POST", headers: { "sec-fetch-site": "same-origin" } });
    const unknown = new Request("https://interviewmate.example/api/generate", { method: "POST" });
    expect(isSameOrigin(safe)).toBe(true);
    expect(isSameOrigin(unknown)).toBe(false);
  });
});

describe("request validation", () => {
  const base = { stage: "extract", language: "english", materials: { resumeText: "x".repeat(300), jobText: "y".repeat(200), extraSources: [] } };
  it("accepts a valid request", () => expect(validateGenerateRequest(base).ok).toBe(true));
  it("rejects a short resume", () => expect(validateGenerateRequest({ ...base, materials: { ...base.materials, resumeText: "short" } }).ok).toBe(false));
  it("rejects unknown stage", () => expect(validateGenerateRequest({ ...base, stage: "hack" }).ok).toBe(false));
  it("requires a profile after extract", () => expect(validateGenerateRequest({ ...base, stage: "analysis" }).ok).toBe(false));
  it("normalises malformed nested profile fields before prompt generation", () => {
    const profile = { candidate: { experience: [{ role: "Community Manager" }] }, job: {} };
    const r = validateGenerateRequest({ ...base, stage: "analysis", profile });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.profile?.candidate.experience[0].highlights).toEqual([]);
  });
});

async function collect(stream: ReadableStream<Uint8Array>): Promise<StreamEvent[]> {
  const text = await new Response(stream).text();
  return text.trim().split("\n").map((l) => JSON.parse(l) as StreamEvent).filter((e) => e.t !== "ping");
}

const REQ = {
  stage: "role" as const,
  language: "english" as const,
  materials: { resumeText: "x".repeat(300), jobText: "y".repeat(200), extraSources: [] },
  profile: undefined,
};

describe("gemini streaming", () => {
  it("streams chunks then done", async () => {
    let seenConfig: Record<string, unknown> = {};
    const client: GenAiLike = {
      models: {
        async generateContentStream({ config }) {
          seenConfig = config;
          return (async function* () {
            yield { text: '{"questions":[{"category":"Intro","question":"Tell me about yourself",' };
            yield { text: '"whyAsked":"w","answer":"I run communities.","star":null,"keyPoints":[],"followUps":[],"needsPersonalDetail":""}]}', candidates: [{ finishReason: "STOP" }] };
          })();
        },
      },
    };
    const events = await collect(streamGeneration(REQ, { client, models: ["m1"] }));
    expect(events[0]).toEqual({ t: "start", model: "m1" });
    expect(events.at(-1)).toEqual({ t: "done" });
    expect(seenConfig).not.toHaveProperty("temperature");
    const text = events.filter((e) => e.t === "chunk").map((e) => (e as { d: string }).d).join("");
    const qs = normalizeQuestions(parseModelJson(text));
    expect(qs.questions[0].question).toBe("Tell me about yourself");
  });

  it("falls back to the next model when one is unavailable", async () => {
    const tried: string[] = [];
    const client: GenAiLike = {
      models: {
        async generateContentStream({ model }) {
          tried.push(model);
          if (model === "bad") throw Object.assign(new Error("models/bad is not found"), { status: 404 });
          return (async function* () {
            yield { text: "{}" };
          })();
        },
      },
    };
    const events = await collect(streamGeneration(REQ, { client, models: ["bad", "good"] }));
    expect(tried).toEqual(["bad", "good"]);
    expect(events.at(-1)).toEqual({ t: "done" });
  });

  it("reports quota errors clearly", async () => {
    const client: GenAiLike = {
      models: {
        async generateContentStream() {
          throw Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 });
        },
      },
    };
    const events = await collect(streamGeneration(REQ, { client, models: ["a"] }));
    const last = events.at(-1) as { t: string; code: string };
    expect(last.t).toBe("error");
    expect(last.code).toBe("rate_limited");
  });

  it("aborts the upstream model request when the client cancels the stream", async () => {
    let aborted = false;
    const client: GenAiLike = {
      models: {
        async generateContentStream({ config }) {
          const signal = config.abortSignal as AbortSignal;
          return await new Promise<AsyncIterable<{ text?: string }>>((_resolve, reject) => {
            signal.addEventListener("abort", () => {
              aborted = true;
              reject(new Error("aborted"));
            }, { once: true });
          });
        },
      },
    };
    const reader = streamGeneration(REQ, { client, models: ["m1"] }).getReader();
    const pendingRead = reader.read();
    await Promise.resolve();
    await reader.cancel();
    await pendingRead.catch(() => undefined);
    expect(aborted).toBe(true);
  });

  it("builds a de-duplicated model list", () => {
    expect(modelList("gemini-x, gemini-3.8-flash")[0]).toBe("gemini-x");
    expect(new Set(modelList("gemini-3.8-flash")).size).toBe(modelList("gemini-3.8-flash").length);
  });
});
