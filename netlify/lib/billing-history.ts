// Shared by /api/billing-history and its tests.

/** PayMongo sends no event when a hosted checkout closes unpaid, so an old pending row is shown as not completed. */
export const PENDING_DISPLAY_LIMIT_HOURS = 24;

export interface PaymentAttemptRow {
  reference_number: string;
  plan_id: string;
  amount_php: number;
  currency: string;
  status: string;
  payment_method: string | null;
  failure_message: string | null;
  created_at: string;
  updated_at: string;
}

export function displayStatus(row: Pick<PaymentAttemptRow, "status" | "created_at">, now = Date.now()): string {
  if (row.status !== "pending") return row.status;
  return now - Date.parse(row.created_at) > PENDING_DISPLAY_LIMIT_HOURS * 3600 * 1000 ? "not_completed" : "pending";
}

