// T3.2 Status and cancel rules: who may move an order, who may cancel it,
// and with which reasons. The one place for role rules (with the T3.11
// server check). The database enforces status and reason rules only.

import {
  CANCEL_REASONS,
  type CancelReason,
  type OrderStatus,
  type StaffRole,
} from "./order";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  new: "preparing",
  preparing: "ready",
  ready: "delivered",
  delivered: null,
  cancelled: null,
};

/** Who may use each reason, and from which statuses (design.md section 7). */
const CANCEL_RULES: Record<
  CancelReason,
  { roles: readonly StaffRole[]; from: readonly OrderStatus[] }
> = {
  item_unavailable: { roles: ["kitchen", "manager"], from: ["new", "preparing"] },
  customer_request: { roles: ["manager"], from: ["new", "preparing"] },
  restaurant_closed: { roles: ["manager"], from: ["new", "preparing"] },
  fake_order: { roles: ["manager"], from: ["new", "preparing", "ready"] },
  no_show: { roles: ["manager"], from: ["ready"] },
};

/** `delivered` and `cancelled` are final. */
export function isFinalStatus(status: OrderStatus): boolean {
  return status === "delivered" || status === "cancelled";
}

/** The one next status, or null at a final status. No undo, no skipping. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  return NEXT_STATUS[status];
}

/** Only the kitchen moves orders forward, one step at a time. */
export function canAdvance(role: StaffRole, status: OrderStatus): boolean {
  return role === "kitchen" && nextStatus(status) !== null;
}

/** Whether `role` may move an order from `from` to `to` (AC8.4). */
export function canMoveTo(
  role: StaffRole,
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  return canAdvance(role, from) && nextStatus(from) === to;
}

/** Reasons `role` may choose at `status`, in the documented order. */
export function allowedCancelReasons(
  role: StaffRole,
  status: OrderStatus,
): CancelReason[] {
  return CANCEL_REASONS.filter((reason) => {
    const rule = CANCEL_RULES[reason];
    return rule.roles.includes(role) && rule.from.includes(status);
  });
}

/** A reason is always required (AC9.2). */
export function canCancel(
  role: StaffRole,
  status: OrderStatus,
  reason: CancelReason | null | undefined,
): boolean {
  return reason != null && allowedCancelReasons(role, status).includes(reason);
}
