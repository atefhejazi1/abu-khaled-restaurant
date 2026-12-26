import "server-only";

import {
  toCustomerView,
  type CustomerItemSource,
  type CustomerOrderSource,
  type CustomerOrderView,
} from "@/lib/domain/order-views";
import { getAdminClient } from "@/lib/supabase/admin";

const TOKEN_PATTERN = /^[0-9a-f]{32}$/;

/**
 * T3.9 The customer's order, opened by its tracking token only. Anything
 * else, such as an order number, never reaches the database.
 * Returns null when there is no such order.
 */
export async function getTrackedOrder(
  token: string,
): Promise<CustomerOrderView | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const db = getAdminClient();

  const order = await db
    .from("orders")
    // Only what the customer view needs: no names or phone leave the database.
    .select("id, order_number, order_type, status, cancel_reason, total_agorot")
    .eq("tracking_token", token)
    .maybeSingle();
  if (order.error) throw new Error("Could not read the order");
  if (!order.data) return null;

  const items = await db
    .from("order_items")
    .select("item_name, quantity, unit_price_agorot, note")
    .eq("order_id", order.data.id)
    .order("id");
  if (items.error) throw new Error("Could not read the order");

  return toCustomerView(
    order.data as CustomerOrderSource,
    items.data as CustomerItemSource[],
  );
}
