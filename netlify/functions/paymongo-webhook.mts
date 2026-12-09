// POST /api/paymongo-webhook: the only place a membership is ever switched on.
// Visiting the success URL does nothing; Pro starts when PayMongo's signed event arrives here.

import type { Config } from "@netlify/functions";
import { json } from "../lib/guard";
import { interpretPaymongoWebhook, rpcFor } from "../lib/paymongo";
import { callRpc, supabaseAdminConfig } from "../lib/supabase-admin";

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const secret = process.env.PAYMONGO_WEBHOOK_SECRET;
  const paymongoKey = process.env.PAYMONGO_SECRET_KEY;
  const admin = supabaseAdminConfig();
  if (!secret || !paymongoKey || !admin) return json({ error: "Webhook service is not configured." }, 503);

  const rawBody = await req.text();
  const action = interpretPaymongoWebhook(rawBody, req.headers.get("paymongo-signature"), {
    secret,
    liveKey: paymongoKey.startsWith("sk_live_"),
  });

  if (action.kind === "reject") {
    if (action.status === 400) console.warn("PayMongo webhook rejected:", action.error);
    return json({ error: action.error }, action.status);
  }
  if (action.kind === "ignore") return json({ received: true, ignored: true });

  const rpc = rpcFor(action);
  if (!rpc) return json({ received: true, ignored: true });
  const result = await callRpc(admin, rpc.name, rpc.args);
  if (!result.ok) {
    // A 500 makes PayMongo retry later; the event ID keeps the retry from applying twice.
    console.error(`InterviewMate ${action.kind} reconciliation failed`, result.status);
    return json({ error: "The event was received but needs a retry." }, 500);
  }
  return json({ received: true, applied: result.data === true });
};

export const config: Config = { path: "/api/paymongo-webhook" };
