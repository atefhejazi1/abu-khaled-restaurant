"use server";

import { requireStaff } from "@/lib/access/staff";
import { advanceOrder, type AdvanceResult } from "@/lib/orders/lifecycle";

export type AdvanceActionResult = AdvanceResult | { outcome: "unauthorized" };

/** T3.14 Checks the account on every call, then moves the order. */
export async function advanceOrderAction(input: unknown): Promise<AdvanceActionResult> {
  const access = await requireStaff(["kitchen"]);
  if (!access.ok) return { outcome: "unauthorized" };
  return advanceOrder(access.staff, input);
}
