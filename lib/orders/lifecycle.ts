import "server-only";

import { z } from "zod";

import type { Staff } from "@/lib/access/staff";
import type { ChangeOrderStatusArgs, ChangeOrderStatusResult } from "@/lib/db/types";
import { STATUS_LABELS } from "@/lib/domain/labels";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/domain/order";
import { canAdvance, nextStatus } from "@/lib/domain/status-rules";
import { getAdminClient } from "@/lib/supabase/admin";

const advanceSchema = z.object({
  orderId: z.number().int().positive(),
  expectedStatus: z.enum(ORDER_STATUSES),
});

export type AdvanceResult =
  | { outcome: "changed"; status: OrderStatus }
  | { outcome: "conflict"; status: OrderStatus; statusLabel: string }
  | { outcome: "refused" }
  | { outcome: "not_found" }
  | { outcome: "invalid" }
  | { outcome: "error" };

/**
 * T3.14 Moves an order one step forward. The role rule comes from T3.2;
 * change_order_status (T2.4) applies it only if the order is still in the
 * status the employee saw, and logs the history in the same call.
 */
export async function advanceOrder(staff: Staff, raw: unknown): Promise<AdvanceResult> {
  const parsed = advanceSchema.safeParse(raw);
  if (!parsed.success) return { outcome: "invalid" };
  const { orderId, expectedStatus } = parsed.data;

  // Only the kitchen moves orders forward, one step, never from a final
  // status (AC8.4). Refused here without touching the database.
  const next = nextStatus(expectedStatus);
  if (!canAdvance(staff.role, expectedStatus) || !next) return { outcome: "refused" };

  const args: ChangeOrderStatusArgs = {
    p_order_id: orderId,
    p_expected_status: expectedStatus,
    p_new_status: next,
    p_cancel_reason: null,
    p_changed_by: staff.id, // AC8.5: the account that made the change
  };
  const { data, error } = await getAdminClient().rpc("change_order_status", args);
  if (error || !data) return { outcome: "error" };

  const result = data as ChangeOrderStatusResult;
  switch (result.outcome) {
    case "changed":
      return { outcome: "changed", status: result.status };
    case "conflict":
      // AC8.6: someone else changed it first; show the current status.
      return {
        outcome: "conflict",
        status: result.status,
        statusLabel: STATUS_LABELS[result.status],
      };
    case "invalid_transition":
      return { outcome: "refused" };
    case "not_found":
      return { outcome: "not_found" };
  }
}
