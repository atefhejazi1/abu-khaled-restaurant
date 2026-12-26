// Database types, written by hand to match supabase/migrations/.
// Money is integer agorot. bigint columns arrive as JSON numbers.

import type { CancelReason, OrderStatus, OrderType } from "@/lib/domain/order";

// ---------- Tables ----------

export type CategoryRow = {
  id: number;
  name: string;
  sort_order: number;
};

export type MenuItemRow = {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price_agorot: number;
  is_available: boolean;
};

/** Columns service_role may insert or update (close_access migration). */
export type MenuItemWrite = Pick<
  MenuItemRow,
  "category_id" | "name" | "description" | "price_agorot" | "is_available"
>;

export type OrderRow = {
  id: number;
  order_number: number;
  tracking_token: string;
  idempotency_key: string;
  customer_first_name: string;
  /** Manager only. Never send to the kitchen (ADR-004). */
  customer_family_name: string;
  /** Manager only. Never send to the kitchen or write to logs (ADR-004). */
  customer_phone: string;
  order_type: OrderType;
  status: OrderStatus;
  cancel_reason: CancelReason | null;
  total_agorot: number;
  /** ISO timestamp with time zone. */
  created_at: string;
};

export type OrderItemRow = {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  unit_price_agorot: number;
  quantity: number;
  note: string | null;
};

export type OrderStatusHistoryRow = {
  id: number;
  order_id: number;
  /** Null when the customer placed the order. */
  changed_by: string | null;
  status: OrderStatus;
  created_at: string;
};

// ---------- Function: record_order ----------

export type RecordOrderLine = {
  menu_item_id: number;
  quantity: number;
  note: string | null;
  /** The price the customer saw. Only used to detect a change. */
  seen_price_agorot: number;
};

export type RecordOrderArgs = {
  p_idempotency_key: string;
  p_customer_first_name: string;
  p_customer_family_name: string;
  p_customer_phone: string;
  p_order_type: OrderType;
  p_items: RecordOrderLine[];
};

export type RecordedOrder = Pick<
  OrderRow,
  "id" | "order_number" | "tracking_token" | "status" | "total_agorot"
>;

export type RecordOrderResult =
  | { outcome: "created"; order: RecordedOrder }
  | { outcome: "existing"; order: RecordedOrder }
  | { outcome: "item_unavailable"; menu_item_ids: number[] }
  | {
      outcome: "quantity_exceeded";
      menu_item_ids: number[];
      max_quantity: number;
    }
  | {
      outcome: "price_changed";
      items: { menu_item_id: number; price_agorot: number }[];
    };

// ---------- Function: change_order_status ----------

export type ChangeOrderStatusArgs = {
  p_order_id: number;
  p_expected_status: OrderStatus;
  p_new_status: OrderStatus;
  p_cancel_reason: CancelReason | null;
  p_changed_by: string;
};

export type ChangeOrderStatusResult =
  | { outcome: "changed"; status: OrderStatus }
  | { outcome: "conflict"; status: OrderStatus }
  | { outcome: "invalid_transition"; status: OrderStatus }
  | { outcome: "not_found" };
