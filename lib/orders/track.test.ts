import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "@/tests/helpers/fake-supabase";

const fake = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminClient: () => fake.current }));

const { getTrackedOrder } = await import("./track");

const TOKEN = "0123456789abcdef0123456789abcdef";

let db: ReturnType<typeof createFakeSupabase>;
beforeEach(() => {
  db = createFakeSupabase();
  fake.current = db.client;
});

describe("getTrackedOrder", () => {
  it("an order number in the address does not open an order", async () => {
    for (const value of ["42", "1", "order-42", TOKEN.toUpperCase(), `${TOKEN}0`]) {
      expect(await getTrackedOrder(value)).toBeNull();
    }
    expect(db.calls).toHaveLength(0);
  });

  it("AC3.3: opens the order by its token with the latest status", async () => {
    db.replyFrom("orders", {
      data: {
        id: 1,
        order_number: 42,
        order_type: "dine_in",
        status: "ready",
        cancel_reason: null,
        total_agorot: 3600,
      },
      error: null,
    });
    db.replyFrom("order_items", {
      data: [{ item_name: "حمص", quantity: 2, unit_price_agorot: 1800, note: null }],
      error: null,
    });

    const view = await getTrackedOrder(TOKEN);

    expect(view).toMatchObject({ order_number: 42, status: "ready", status_label: "جاهز" });
    const orderSelect = db.calls.find((c) => c.name === "orders")!.steps[0];
    expect(orderSelect).not.toMatch(/phone|family_name|first_name/);
  });

  it("returns null for an unknown token", async () => {
    db.replyFrom("orders", { data: null, error: null });
    expect(await getTrackedOrder(TOKEN)).toBeNull();
  });
});
