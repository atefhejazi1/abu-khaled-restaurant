import "server-only";

import type { RecordOrderArgs, RecordOrderResult } from "@/lib/db/types";
import {
  missingFields,
  orderInputSchema,
  type CustomerField,
} from "@/lib/domain/order-input";
import { getAdminClient } from "@/lib/supabase/admin";

/** What the checkout page receives. Never names or phone. */
export type SubmitOrderResult =
  | {
      outcome: "created" | "existing";
      trackingToken: string;
      orderNumber: number;
      totalAgorot: number;
    }
  | { outcome: "missing_fields"; fields: CustomerField[] }
  | { outcome: "item_unavailable"; menuItemIds: number[] }
  | { outcome: "quantity_exceeded"; menuItemIds: number[]; maxQuantity: number }
  | {
      outcome: "price_changed";
      items: { menuItemId: number; priceAgorot: number }[];
    }
  | { outcome: "invalid" }
  | { outcome: "error" };

/**
 * T3.6 Checks the request in the order of design.md section 5, then records
 * it with record_order (T2.3).
 */
export async function submitOrder(raw: unknown): Promise<SubmitOrderResult> {
  const parsed = orderInputSchema.safeParse(raw);
  if (!parsed.success) return { outcome: "invalid" };
  const input = parsed.data;
  const db = getAdminClient();

  // 1. AC4.2: a known key returns the original order, whatever was sent now.
  const known = await db
    .from("orders")
    .select("tracking_token, order_number, total_agorot")
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();
  if (known.error) return { outcome: "error" };
  if (known.data) {
    return {
      outcome: "existing",
      trackingToken: known.data.tracking_token,
      orderNumber: known.data.order_number,
      totalAgorot: known.data.total_agorot,
    };
  }

  // 2. AC2.6: names and phone are required. Nothing is recorded.
  const missing = missingFields(input);
  if (missing.length > 0) return { outcome: "missing_fields", fields: missing };

  // 3-5. record_order checks the key again, hidden items (AC2.3), the
  // combined quantity (AC2.2), and prices (AC2.4), then saves everything.
  const args: RecordOrderArgs = {
    p_idempotency_key: input.idempotencyKey,
    p_customer_first_name: input.firstName,
    p_customer_family_name: input.familyName,
    p_customer_phone: input.phone,
    p_order_type: input.orderType,
    p_items: input.lines.map((line) => ({
      menu_item_id: line.menuItemId,
      quantity: line.quantity,
      note: line.note,
      seen_price_agorot: line.seenPriceAgorot,
    })),
  };
  const { data, error } = await db.rpc("record_order", args);
  if (error || !data) return { outcome: "error" }; // no details: may hold input

  const result = data as RecordOrderResult;
  switch (result.outcome) {
    case "created":
    case "existing":
      return {
        outcome: result.outcome,
        trackingToken: result.order.tracking_token,
        orderNumber: result.order.order_number,
        totalAgorot: result.order.total_agorot,
      };
    case "item_unavailable":
      return { outcome: "item_unavailable", menuItemIds: result.menu_item_ids };
    case "quantity_exceeded":
      return {
        outcome: "quantity_exceeded",
        menuItemIds: result.menu_item_ids,
        maxQuantity: result.max_quantity,
      };
    case "price_changed":
      return {
        outcome: "price_changed",
        items: result.items.map((item) => ({
          menuItemId: item.menu_item_id,
          priceAgorot: item.price_agorot,
        })),
      };
  }
}
