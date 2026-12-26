import { describe, expect, it } from "vitest";

import {
  CANCEL_REASONS,
  ORDER_STATUSES,
  STAFF_ROLES,
  type CancelReason,
  type OrderStatus,
  type StaffRole,
} from "./order";
import {
  allowedCancelReasons,
  canAdvance,
  canCancel,
  canMoveTo,
  isFinalStatus,
  nextStatus,
} from "./status-rules";

// Written out by hand from the table in AGENTS.md / design.md section 7,
// independent of the implementation.
const ALLOWED_CANCELS: readonly [StaffRole, OrderStatus, CancelReason][] = [
  ["kitchen", "new", "item_unavailable"],
  ["kitchen", "preparing", "item_unavailable"],
  ["manager", "new", "item_unavailable"],
  ["manager", "new", "customer_request"],
  ["manager", "new", "restaurant_closed"],
  ["manager", "new", "fake_order"],
  ["manager", "preparing", "item_unavailable"],
  ["manager", "preparing", "customer_request"],
  ["manager", "preparing", "restaurant_closed"],
  ["manager", "preparing", "fake_order"],
  ["manager", "ready", "fake_order"],
  ["manager", "ready", "no_show"],
];

const isAllowed = (role: StaffRole, status: OrderStatus, reason: CancelReason) =>
  ALLOWED_CANCELS.some(
    ([r, s, c]) => r === role && s === status && c === reason,
  );

describe("cancel: every role × status × reason", () => {
  for (const role of STAFF_ROLES) {
    for (const status of ORDER_STATUSES) {
      for (const reason of CANCEL_REASONS) {
        const expected = isAllowed(role, status, reason);
        it(`${role} ${status} ${reason} → ${expected ? "allowed" : "refused"}`, () => {
          expect(canCancel(role, status, reason)).toBe(expected);
        });
      }

      it(`${role} ${status} without a reason → refused (AC9.2)`, () => {
        expect(canCancel(role, status, null)).toBe(false);
        expect(canCancel(role, status, undefined)).toBe(false);
      });
    }
  }
});

describe("cancel: named criteria", () => {
  it("AC9.3: kitchen cannot cancel a ready or delivered order", () => {
    expect(allowedCancelReasons("kitchen", "ready")).toEqual([]);
    expect(allowedCancelReasons("kitchen", "delivered")).toEqual([]);
  });

  it("the kitchen only ever has «نفدت وجبة»", () => {
    expect(allowedCancelReasons("kitchen", "new")).toEqual(["item_unavailable"]);
    expect(allowedCancelReasons("kitchen", "preparing")).toEqual([
      "item_unavailable",
    ]);
  });

  it("AC19.4, AC19.5: a ready order offers the manager only fake_order and no_show", () => {
    expect(allowedCancelReasons("manager", "ready")).toEqual([
      "fake_order",
      "no_show",
    ]);
  });

  it("AC19.6: nobody cancels a delivered or cancelled order", () => {
    for (const role of STAFF_ROLES) {
      expect(allowedCancelReasons(role, "delivered")).toEqual([]);
      expect(allowedCancelReasons(role, "cancelled")).toEqual([]);
    }
  });

  it("AC19.7: customer_request is manager only", () => {
    for (const status of ORDER_STATUSES) {
      expect(canCancel("kitchen", status, "customer_request")).toBe(false);
    }
    expect(canCancel("manager", "new", "customer_request")).toBe(true);
  });

  it("no_show only from ready (D44)", () => {
    expect(canCancel("manager", "new", "no_show")).toBe(false);
    expect(canCancel("manager", "preparing", "no_show")).toBe(false);
    expect(canCancel("manager", "ready", "no_show")).toBe(true);
  });
});

describe("moving forward", () => {
  it("one step at a time", () => {
    expect(nextStatus("new")).toBe("preparing");
    expect(nextStatus("preparing")).toBe("ready");
    expect(nextStatus("ready")).toBe("delivered");
    expect(nextStatus("delivered")).toBeNull();
    expect(nextStatus("cancelled")).toBeNull();
  });

  it("delivered and cancelled are final", () => {
    expect(ORDER_STATUSES.filter(isFinalStatus)).toEqual(["delivered", "cancelled"]);
  });

  it("only the kitchen moves orders forward", () => {
    for (const status of ORDER_STATUSES) {
      expect(canAdvance("manager", status)).toBe(false);
    }
    expect(canAdvance("kitchen", "new")).toBe(true);
    expect(canAdvance("kitchen", "preparing")).toBe(true);
    expect(canAdvance("kitchen", "ready")).toBe(true);
    expect(canAdvance("kitchen", "delivered")).toBe(false);
    expect(canAdvance("kitchen", "cancelled")).toBe(false);
  });

  it("AC8.4: no step back, no skipping, no move to cancelled", () => {
    const allowedMoves = [
      ["new", "preparing"],
      ["preparing", "ready"],
      ["ready", "delivered"],
    ];
    for (const role of STAFF_ROLES) {
      for (const from of ORDER_STATUSES) {
        for (const to of ORDER_STATUSES) {
          const expected =
            role === "kitchen" &&
            allowedMoves.some(([f, t]) => f === from && t === to);
          expect(canMoveTo(role, from, to), `${role} ${from}→${to}`).toBe(expected);
        }
      }
    }
  });
});
