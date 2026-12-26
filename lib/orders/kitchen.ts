import "server-only";

import {
  toKitchenView,
  type KitchenItemSource,
  type KitchenOrderSource,
  type KitchenOrderView,
} from "@/lib/domain/order-views";
import type { OrderStatus } from "@/lib/domain/order";
import { getAdminClient } from "@/lib/supabase/admin";

/** Statuses the kitchen works on. delivered and cancelled are final. */
const OPEN_STATUSES: OrderStatus[] = ["new", "preparing", "ready"];

// Only the kitchen columns: the phone and family name never leave the
// database for a kitchen request (AC7.4, AC12.2, ADR-004).
const ORDER_COLUMNS =
  "id, order_number, customer_first_name, order_type, status, cancel_reason, total_agorot, created_at";
const ITEM_COLUMNS = "order_id, item_name, quantity, note";

/** T3.12 Open orders, oldest first, as kitchen views. Never cached. */
export async function getKitchenOrders(): Promise<KitchenOrderView[]> {
  const db = getAdminClient();

  const orders = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .in("status", OPEN_STATUSES)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (orders.error) throw new Error("Could not read kitchen orders");

  const rows = orders.data as KitchenOrderSource[];
  if (rows.length === 0) return [];

  const items = await db
    .from("order_items")
    .select(ITEM_COLUMNS)
    .in(
      "order_id",
      rows.map((row) => row.id),
    )
    .order("id", { ascending: true });
  if (items.error) throw new Error("Could not read kitchen orders");

  const byOrder = new Map<number, KitchenItemSource[]>();
  for (const item of items.data as (KitchenItemSource & { order_id: number })[]) {
    const list = byOrder.get(item.order_id) ?? [];
    list.push(item);
    byOrder.set(item.order_id, list);
  }

  return rows.map((row) => toKitchenView(row, byOrder.get(row.id) ?? []));
}
