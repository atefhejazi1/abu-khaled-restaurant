import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "@/tests/helpers/fake-supabase";

const fake = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminClient: () => fake.current }));

const { advanceOrder } = await import("./lifecycle");

const kitchen = { id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", role: "kitchen" as const };
const manager = { id: "ffffffff-bbbb-4ccc-8ddd-eeeeeeeeeeee", role: "manager" as const };

let db: ReturnType<typeof createFakeSupabase>;
beforeEach(() => {
  db = createFakeSupabase();
  fake.current = db.client;
});

describe("advanceOrder", () => {
  it.each([
    ["new", "preparing"],
    ["preparing", "ready"],
    ["ready", "delivered"],
  ] as const)("AC8.1-AC8.3: kitchen moves %s to %s in one call", async (from, to) => {
    db.replyRpc("change_order_status", { data: { outcome: "changed", status: to }, error: null });

    expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: from })).toEqual({
      outcome: "changed",
      status: to,
    });
    // AC8.5: the account is passed so the history records it.
    expect(db.calls[0].args).toEqual({
      p_order_id: 5,
      p_expected_status: from,
      p_new_status: to,
      p_cancel_reason: null,
      p_changed_by: kitchen.id,
    });
  });

  it("AC8.4: nothing moves from a final status, without calling the database", async () => {
    for (const from of ["delivered", "cancelled"] as const) {
      expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: from })).toEqual({
        outcome: "refused",
      });
    }
    expect(db.calls).toHaveLength(0);
  });

  it("only the kitchen moves orders forward", async () => {
    expect(await advanceOrder(manager, { orderId: 5, expectedStatus: "new" })).toEqual({
      outcome: "refused",
    });
    expect(db.calls).toHaveLength(0);
  });

  it("AC8.6: the second change gets the current status", async () => {
    db.replyRpc("change_order_status", {
      data: { outcome: "conflict", status: "ready" },
      error: null,
    });

    expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: "new" })).toEqual({
      outcome: "conflict",
      status: "ready",
      statusLabel: "جاهز",
    });
  });

  it("refuses malformed input", async () => {
    expect(await advanceOrder(kitchen, { orderId: "5", expectedStatus: "new" })).toEqual({
      outcome: "invalid",
    });
    expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: "done" })).toEqual({
      outcome: "invalid",
    });
    expect(db.calls).toHaveLength(0);
  });

  it("maps not_found and database errors", async () => {
    db.replyRpc("change_order_status", { data: { outcome: "not_found" }, error: null });
    db.replyRpc("change_order_status", { data: null, error: { message: "x" } });
    expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: "new" })).toEqual({
      outcome: "not_found",
    });
    expect(await advanceOrder(kitchen, { orderId: 5, expectedStatus: "new" })).toEqual({
      outcome: "error",
    });
  });
});
