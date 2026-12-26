import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "@/tests/helpers/fake-supabase";

const fake = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminClient: () => fake.current }));

const { getKitchenOrders } = await import("./kitchen");

let db: ReturnType<typeof createFakeSupabase>;
beforeEach(() => {
  db = createFakeSupabase();
  fake.current = db.client;
});

const row = (id: number, total_agorot: number) => ({
  id,
  order_number: 100 + id,
  customer_first_name: "سامي",
  order_type: "dine_in",
  status: "new",
  cancel_reason: null,
  total_agorot,
  created_at: "2026-12-26T10:00:00Z",
});

describe("getKitchenOrders", () => {
  it("AC7.4, AC12.2: never asks the database for the phone or family name", async () => {
    db.replyFrom("orders", { data: [row(1, 1000)], error: null });
    db.replyFrom("order_items", { data: [], error: null });

    const views = await getKitchenOrders();

    const allSteps = db.calls.flatMap((c) => c.steps).join(" ");
    expect(allSteps).not.toMatch(/customer_phone|customer_family_name|\*/);
    expect(views[0]).not.toHaveProperty("customer_phone");
  });

  it("asks only for open statuses, oldest first", async () => {
    db.replyFrom("orders", { data: [], error: null });

    expect(await getKitchenOrders()).toEqual([]);

    const steps = db.calls[0].steps.join(" ");
    expect(steps).toContain('in(["status",["new","preparing","ready"]])');
    expect(steps).toContain('order(["created_at",{"ascending":true}])');
    expect(db.calls).toHaveLength(1); // no item query for an empty list
  });

  it("attaches each order's items, and AC7.5/AC7.6 flags large orders", async () => {
    db.replyFrom("orders", { data: [row(1, 20000), row(2, 20001)], error: null });
    db.replyFrom("order_items", {
      data: [
        { order_id: 2, item_name: "كباب", quantity: 3, note: "حار" },
        { order_id: 1, item_name: "حمص", quantity: 1, note: null },
      ],
      error: null,
    });

    const [first, second] = await getKitchenOrders();

    expect(first.items).toEqual([{ item_name: "حمص", quantity: 1, note: null }]);
    expect(first.is_large_order).toBe(false);
    expect(second.items).toEqual([{ item_name: "كباب", quantity: 3, note: "حار" }]);
    expect(second.is_large_order).toBe(true);
  });
});
