// The single source of truth for paid plans on the server. The public plan list, the GCash pay
// panel and the payment the database records all read from here, so the price a member is shown
// is the price that is recorded and checked.

export const PLAN_IDS = ["pro-monthly", "pro-annual"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

interface PlanDefinition {
  name: string;
  defaultPhp: number;
  periodDays: number;
  envKey: string;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  "pro-monthly": { name: "InterviewMate Pro: 30-day access", defaultPhp: 399, periodDays: 30, envKey: "BILLING_PRO_MONTHLY_PHP" },
  "pro-annual": { name: "InterviewMate Pro: 365-day access", defaultPhp: 3990, periodDays: 365, envKey: "BILLING_PRO_ANNUAL_PHP" },
};

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

/** Price in whole pesos. An owner may override it in the host's settings; anything invalid falls back to the default. */
export function planPricePhp(planId: PlanId, env: Record<string, string | undefined> = process.env): number {
  const plan = PLANS[planId];
  const configured = Number(env[plan.envKey] ?? plan.defaultPhp);
  return Number.isSafeInteger(configured) && configured >= 1 && configured <= 100000 ? configured : plan.defaultPhp;
}
