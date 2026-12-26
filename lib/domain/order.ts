// Order codes: the one place they are defined in TypeScript.
// Must match the check constraints in
// supabase/migrations/20261226000001_tables.sql (order.test.ts checks this).
// Plain module: no database or Next.js imports.

export const ORDER_STATUSES = [
  "new",
  "preparing",
  "ready",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CANCEL_REASONS = [
  "item_unavailable",
  "customer_request",
  "restaurant_closed",
  "fake_order",
  "no_show",
] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];

export const ORDER_TYPES = ["dine_in", "takeaway"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const STAFF_ROLES = ["kitchen", "manager"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
