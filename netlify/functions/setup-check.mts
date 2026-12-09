// GET /api/setup-check: tells the site owner whether sign-up and payments are wired correctly.
// The answer holds only states and plain hints; no key or secret ever leaves this function.

import type { Config } from "@netlify/functions";
import { json, throttle } from "../lib/guard";
import { runSetupCheck } from "../lib/setup-check";

export default async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`setup-check:${ip}`, 6, 60 * 1000)) return json({ error: "Too many checks. Wait a minute and try again." }, 429);
  const origin = new URL(req.url).origin;
  const report = await runSetupCheck(process.env, origin);
  return json({ ...report, checkedAt: new Date().toISOString(), site: origin });
};

export const config: Config = {
  path: "/api/setup-check",
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
