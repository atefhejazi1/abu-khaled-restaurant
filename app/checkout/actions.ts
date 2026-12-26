"use server";

import { submitOrder, type SubmitOrderResult } from "@/lib/orders/submit";

/** Passes the input to the Ordering module, which validates it (T3.6). */
export async function submitOrderAction(input: unknown): Promise<SubmitOrderResult> {
  return submitOrder(input);
}
