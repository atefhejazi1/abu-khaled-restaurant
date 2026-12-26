// T3.3 Order views: one reply per audience, each copied field by field from
// its own allowed list. Never spread a database row into a reply (ADR-004).

import type { OrderItemRow, OrderRow } from "@/lib/db/types";

import { isLargeOrder } from "./cart";
import {
  CANCEL_REASON_TEXTS,
  CANCELLED_CONTACT_US,
  HIDDEN_FROM_CUSTOMER,
  STATUS_LABELS,
} from "./labels";
import type { CancelReason, OrderStatus, OrderType } from "./order";

// ---------- Customer (tracking page) ----------
// No names, no phone, no reason code. Anyone holding the link sees this.

export type CustomerOrderItem = {
  item_name: string;
  quantity: number;
  unit_price_agorot: number;
  note: string | null;
};

export type CustomerOrderView = {
  order_number: number;
  order_type: OrderType;
  status: OrderStatus;
  /** For fake_order and no_show: «ملغي، تواصل مع المطعم» (AC3.4). */
  status_label: string;
  /** Reason text for other cancellations (AC3.2); otherwise null. */
  cancel_reason_text: string | null;
  items: CustomerOrderItem[];
  total_agorot: number;
  is_large_order: boolean;
};

/** Order columns the customer view reads; fetch only these. */
export type CustomerOrderSource = Pick<
  OrderRow,
  "order_number" | "order_type" | "status" | "cancel_reason" | "total_agorot"
>;
export type CustomerItemSource = Pick<
  OrderItemRow,
  "item_name" | "quantity" | "unit_price_agorot" | "note"
>;

export function toCustomerView(
  order: CustomerOrderSource,
  items: readonly CustomerItemSource[],
): CustomerOrderView {
  const hidden =
    order.cancel_reason !== null &&
    HIDDEN_FROM_CUSTOMER.includes(order.cancel_reason);

  return {
    order_number: order.order_number,
    order_type: order.order_type,
    status: order.status,
    status_label: hidden ? CANCELLED_CONTACT_US : STATUS_LABELS[order.status],
    cancel_reason_text:
      order.cancel_reason === null || hidden
        ? null
        : CANCEL_REASON_TEXTS[order.cancel_reason],
    items: items.map((item) => ({
      item_name: item.item_name,
      quantity: item.quantity,
      unit_price_agorot: item.unit_price_agorot,
      note: item.note,
    })),
    total_agorot: order.total_agorot,
    is_large_order: isLargeOrder(order.total_agorot),
  };
}

// ---------- Kitchen ----------
// First name only. Never the family name or the phone (AC7.4, AC12.2).

export type KitchenOrderItem = {
  item_name: string;
  quantity: number;
  note: string | null;
};

export type KitchenOrderView = {
  id: number;
  order_number: number;
  customer_first_name: string;
  order_type: OrderType;
  status: OrderStatus;
  status_label: string;
  cancel_reason: CancelReason | null;
  cancel_reason_text: string | null;
  items: KitchenOrderItem[];
  total_agorot: number;
  is_large_order: boolean;
  created_at: string;
};

/** Order columns the kitchen view reads; fetch only these (never the phone
 * or the family name). */
export type KitchenOrderSource = Pick<
  OrderRow,
  | "id"
  | "order_number"
  | "customer_first_name"
  | "order_type"
  | "status"
  | "cancel_reason"
  | "total_agorot"
  | "created_at"
>;
export type KitchenItemSource = Pick<OrderItemRow, "item_name" | "quantity" | "note">;

export function toKitchenView(
  order: KitchenOrderSource,
  items: readonly KitchenItemSource[],
): KitchenOrderView {
  return {
    id: order.id,
    order_number: order.order_number,
    customer_first_name: order.customer_first_name,
    order_type: order.order_type,
    status: order.status,
    status_label: STATUS_LABELS[order.status],
    cancel_reason: order.cancel_reason,
    cancel_reason_text:
      order.cancel_reason === null ? null : CANCEL_REASON_TEXTS[order.cancel_reason],
    items: items.map((item) => ({
      item_name: item.item_name,
      quantity: item.quantity,
      note: item.note,
    })),
    total_agorot: order.total_agorot,
    is_large_order: isLargeOrder(order.total_agorot),
    created_at: order.created_at,
  };
}

// ---------- Manager ----------
// All customer fields (AC12.4, AC19.1).

export type ManagerOrderItem = KitchenOrderItem & { unit_price_agorot: number };

export type ManagerOrderView = Omit<KitchenOrderView, "items"> & {
  customer_family_name: string;
  customer_phone: string;
  items: ManagerOrderItem[];
};

export function toManagerView(
  order: OrderRow,
  items: readonly OrderItemRow[],
): ManagerOrderView {
  return {
    id: order.id,
    order_number: order.order_number,
    customer_first_name: order.customer_first_name,
    customer_family_name: order.customer_family_name,
    customer_phone: order.customer_phone,
    order_type: order.order_type,
    status: order.status,
    status_label: STATUS_LABELS[order.status],
    cancel_reason: order.cancel_reason,
    cancel_reason_text:
      order.cancel_reason === null ? null : CANCEL_REASON_TEXTS[order.cancel_reason],
    items: items.map((item) => ({
      item_name: item.item_name,
      quantity: item.quantity,
      unit_price_agorot: item.unit_price_agorot,
      note: item.note,
    })),
    total_agorot: order.total_agorot,
    is_large_order: isLargeOrder(order.total_agorot),
    created_at: order.created_at,
  };
}
