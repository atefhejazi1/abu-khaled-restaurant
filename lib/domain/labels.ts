// Interface texts for statuses and cancel reasons, exactly as written in
// design.md sections 6 and 7 and D21. Do not reword here.

import type { CancelReason, OrderStatus, OrderType } from "./order";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "جديد",
  preparing: "قيد التحضير",
  ready: "جاهز",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};

/** Staff text for each reason. Also the customer text, except hidden ones. */
export const CANCEL_REASON_TEXTS: Record<CancelReason, string> = {
  item_unavailable: "نفدت وجبة",
  customer_request: "الزبون طلب الإلغاء",
  restaurant_closed: "المطعم مسكّر",
  fake_order: "طلب وهمي",
  no_show: "الزبون ما إجا",
};

/** Reasons the customer must never see (AC3.4, D33). */
export const HIDDEN_FROM_CUSTOMER: readonly CancelReason[] = [
  "fake_order",
  "no_show",
];

/** What the customer sees instead of a hidden reason (D21). */
export const CANCELLED_CONTACT_US = "ملغي، تواصل مع المطعم";

export const LARGE_ORDER_BADGE = "طلب كبير";

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  dine_in: "هنا",
  takeaway: "سفري",
};

/** Shown to the customer for a total above 200 shekels (AC2.5, D21). */
export const LARGE_ORDER_CUSTOMER_MESSAGE = "قد يتصل بك المطعم للتأكد";

/** Kitchen button for the next step, by current status (AC8.1-AC8.3). */
export const KITCHEN_NEXT_ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  new: "ابدأ التحضير",
  preparing: "جاهز",
  ready: "تم التسليم",
};
