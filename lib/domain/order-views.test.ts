import { describe, expect, it } from "vitest";

import type { OrderItemRow, OrderRow } from "@/lib/db/types";

import type { CancelReason } from "./order";
import { toCustomerView, toKitchenView, toManagerView } from "./order-views";

// Invented test data only.
const PHONE = "0599123456";
const FAMILY = "تجربةعائلة";
const TOKEN = "0123456789abcdef0123456789abcdef";
const KEY = "11111111-2222-4333-8444-555555555555";

const order = (overrides: Partial<OrderRow> = {}): OrderRow => ({
  id: 7,
  order_number: 42,
  tracking_token: TOKEN,
  idempotency_key: KEY,
  customer_first_name: "سامي",
  customer_family_name: FAMILY,
  customer_phone: PHONE,
  order_type: "takeaway",
  status: "new",
  cancel_reason: null,
  total_agorot: 9500,
  created_at: "2026-12-26T10:00:00Z",
  ...overrides,
});

const items: OrderItemRow[] = [
  {
    id: 1,
    order_id: 7,
    menu_item_id: 3,
    item_name: "مشاوي مشكلة",
    unit_price_agorot: 9500,
    quantity: 1,
    note: "بدون بصل",
  },
];

const cancelled = (reason: CancelReason) =>
  order({ status: "cancelled", cancel_reason: reason });

describe("kitchen view (AC7.4, AC12.2)", () => {
  it("has no phone number or family name", () => {
    const view = toKitchenView(order(), items);
    expect(view).not.toHaveProperty("customer_phone");
    expect(view).not.toHaveProperty("customer_family_name");
    const json = JSON.stringify(view);
    expect(json).not.toContain(PHONE);
    expect(json).not.toContain(FAMILY);
  });

  it("has no tracking token or idempotency key", () => {
    const json = JSON.stringify(toKitchenView(order(), items));
    expect(json).not.toContain(TOKEN);
    expect(json).not.toContain(KEY);
  });

  it("has what the kitchen needs (AC7.1)", () => {
    const view = toKitchenView(order(), items);
    expect(view).toMatchObject({
      order_number: 42,
      customer_first_name: "سامي",
      order_type: "takeaway",
      total_agorot: 9500,
      items: [{ item_name: "مشاوي مشكلة", quantity: 1, note: "بدون بصل" }],
    });
  });

  it("shows the staff text of any cancel reason, hidden ones too (AC7.7)", () => {
    expect(toKitchenView(cancelled("fake_order"), items).cancel_reason_text).toBe(
      "طلب وهمي",
    );
  });

  it("does not pass on unknown new fields", () => {
    const withExtra = { ...order(), secret_column: "x" } as OrderRow;
    expect(toKitchenView(withExtra, items)).not.toHaveProperty("secret_column");
  });
});

describe("manager view (AC12.4)", () => {
  it("has the phone number and family name", () => {
    const view = toManagerView(order(), items);
    expect(view.customer_phone).toBe(PHONE);
    expect(view.customer_family_name).toBe(FAMILY);
    expect(view.customer_first_name).toBe("سامي");
  });

  it("has no tracking token or idempotency key", () => {
    const json = JSON.stringify(toManagerView(order(), items));
    expect(json).not.toContain(TOKEN);
    expect(json).not.toContain(KEY);
  });
});

describe("customer view", () => {
  it("has no names, phone, token, key, or internal id", () => {
    const view = toCustomerView(order(), items);
    const json = JSON.stringify(view);
    for (const value of [PHONE, FAMILY, "سامي", TOKEN, KEY]) {
      expect(json).not.toContain(value);
    }
    expect(view).not.toHaveProperty("id");
  });

  it("AC3.4: hides fake_order and no_show completely", () => {
    for (const reason of ["fake_order", "no_show"] as const) {
      const view = toCustomerView(cancelled(reason), items);
      expect(view.status_label).toBe("ملغي، تواصل مع المطعم");
      expect(view.cancel_reason_text).toBeNull();
      const json = JSON.stringify(view);
      expect(json).not.toContain(reason);
      expect(json).not.toContain("طلب وهمي");
      expect(json).not.toContain("الزبون ما إجا");
    }
  });

  it("AC3.2: shows «ملغي» and the reason for the other reasons", () => {
    const expected = {
      item_unavailable: "نفدت وجبة",
      customer_request: "الزبون طلب الإلغاء",
      restaurant_closed: "المطعم مسكّر",
    } as const;
    for (const [reason, text] of Object.entries(expected)) {
      const view = toCustomerView(cancelled(reason as CancelReason), items);
      expect(view.status_label).toBe("ملغي");
      expect(view.cancel_reason_text).toBe(text);
      expect(JSON.stringify(view)).not.toContain(reason);
    }
  });

  it("shows the status label and no reason for an open order", () => {
    const view = toCustomerView(order({ status: "preparing" }), items);
    expect(view.status_label).toBe("قيد التحضير");
    expect(view.cancel_reason_text).toBeNull();
  });

  it("flags a large order only above 200 shekels", () => {
    expect(toCustomerView(order({ total_agorot: 20000 }), items).is_large_order).toBe(
      false,
    );
    expect(toCustomerView(order({ total_agorot: 20001 }), items).is_large_order).toBe(
      true,
    );
  });
});
