import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "@/tests/helpers/fake-supabase";

const fake = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminClient: () => fake.current }));

const { submitOrder } = await import("./submit");

// Invented data only.
const KEY = "11111111-2222-4333-8444-555555555555";
const input = {
  idempotencyKey: KEY,
  firstName: "سامي",
  familyName: "تجربة",
  phone: "0599123456",
  orderType: "takeaway",
  lines: [{ menuItemId: 9, quantity: 2, note: null, seenPriceAgorot: 1800 }],
};
const order = {
  id: 1,
  order_number: 42,
  tracking_token: "0123456789abcdef0123456789abcdef",
  status: "new",
  total_agorot: 3600,
};

let db: ReturnType<typeof createFakeSupabase>;
beforeEach(() => {
  db = createFakeSupabase();
  fake.current = db.client;
});

const rpcCalls = () => db.calls.filter((c) => c.kind === "rpc");

describe("submitOrder", () => {
  it("AC2.1: records a new order and returns token, number, and total only", async () => {
    db.replyFrom("orders", { data: null, error: null });
    db.replyRpc("record_order", { data: { outcome: "created", order }, error: null });

    const result = await submitOrder(input);

    expect(result).toEqual({
      outcome: "created",
      trackingToken: order.tracking_token,
      orderNumber: 42,
      totalAgorot: 3600,
    });
    expect(JSON.stringify(result)).not.toContain(input.phone);
    expect(rpcCalls()[0].args).toMatchObject({
      p_idempotency_key: KEY,
      p_items: [{ menu_item_id: 9, quantity: 2, note: null, seen_price_agorot: 1800 }],
    });
  });

  it("AC4.2: a known key returns the original order before any other check", async () => {
    db.replyFrom("orders", {
      data: { tracking_token: order.tracking_token, order_number: 42, total_agorot: 3600 },
      error: null,
    });

    const result = await submitOrder({ ...input, firstName: "", phone: "" });

    expect(result).toMatchObject({ outcome: "existing", orderNumber: 42 });
    expect(rpcCalls()).toHaveLength(0);
  });

  it("AC2.6: missing names or phone records nothing", async () => {
    db.replyFrom("orders", { data: null, error: null });

    const result = await submitOrder({ ...input, familyName: " ", phone: "" });

    expect(result).toEqual({ outcome: "missing_fields", fields: ["familyName", "phone"] });
    expect(rpcCalls()).toHaveLength(0);
  });

  it("AC2.3: a hidden item is reported and nothing is recorded", async () => {
    db.replyFrom("orders", { data: null, error: null });
    db.replyRpc("record_order", {
      data: { outcome: "item_unavailable", menu_item_ids: [9] },
      error: null,
    });

    expect(await submitOrder(input)).toEqual({
      outcome: "item_unavailable",
      menuItemIds: [9],
    });
  });

  it("AC2.4: a changed price returns the current price", async () => {
    db.replyFrom("orders", { data: null, error: null });
    db.replyRpc("record_order", {
      data: { outcome: "price_changed", items: [{ menu_item_id: 9, price_agorot: 2000 }] },
      error: null,
    });

    expect(await submitOrder(input)).toEqual({
      outcome: "price_changed",
      items: [{ menuItemId: 9, priceAgorot: 2000 }],
    });
  });

  it("AC2.2: more than 20 combined is reported with the maximum", async () => {
    db.replyFrom("orders", { data: null, error: null });
    db.replyRpc("record_order", {
      data: { outcome: "quantity_exceeded", menu_item_ids: [9], max_quantity: 20 },
      error: null,
    });

    expect(await submitOrder(input)).toEqual({
      outcome: "quantity_exceeded",
      menuItemIds: [9],
      maxQuantity: 20,
    });
  });

  it("refuses malformed input without touching the database", async () => {
    expect(await submitOrder({ ...input, idempotencyKey: "nope" })).toEqual({
      outcome: "invalid",
    });
    expect(await submitOrder({ ...input, lines: [] })).toEqual({ outcome: "invalid" });
    expect(db.calls).toHaveLength(0);
  });

  it("returns a plain error, without details, when the database fails", async () => {
    db.replyFrom("orders", { data: null, error: null });
    db.replyRpc("record_order", {
      data: null,
      error: { message: `violates check, phone ${input.phone}` },
    });

    const result = await submitOrder(input);
    expect(result).toEqual({ outcome: "error" });
  });
});
