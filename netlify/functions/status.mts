// GET /api/status: reports whether the AI service is configured. Never reveals the key itself.

import type { Config } from "@netlify/functions";
import { json } from "../lib/guard";
import { modelList } from "../lib/gemini";

export default async () => {
  return json({
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    provider: "Google Gemini API",
    // Set GEMINI_TIER=paid in Netlify only after enabling billing on the Gemini API project.
    // It changes the data-use notice shown to users, so it must be accurate.
    tier: process.env.GEMINI_TIER === "paid" ? "paid" : "free",
    models: modelList(process.env.GEMINI_MODEL),
    // The interview coach works on both tiers; on the free tier the page shows a data notice first.
    coach: { ai: Boolean(process.env.GEMINI_API_KEY), noticeRequired: process.env.GEMINI_TIER !== "paid" },
  });
};

export const config: Config = {
  path: "/api/status",
};
