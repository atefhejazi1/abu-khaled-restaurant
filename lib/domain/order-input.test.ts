import { describe, expect, it } from "vitest";

import { missingFields, orderInputSchema } from "./order-input";

const valid = {
  idempotencyKey: "11111111-2222-4333-8444-555555555555",
  firstName: " سامي ",
  familyName: "تجربة",
  phone: "0599 123 456",
  orderType: "takeaway",
  lines: [{ menuItemId: 1, quantity: 2, note: "  ", seenPriceAgorot: 4500 }],
};

describe("orderInputSchema", () => {
  it("accepts a valid order, trims names, and turns a blank note into null", () => {
    const parsed = orderInputSchema.parse(valid);
    expect(parsed.firstName).toBe("سامي");
    expect(parsed.lines[0].note).toBeNull();
  });

  it("adds no phone format rules", () => {
    for (const phone of ["0599123456", "+972 59 912 3456", "abc"]) {
      expect(orderInputSchema.safeParse({ ...valid, phone }).success).toBe(true);
    }
  });

  it("refuses a phone longer than 20 characters", () => {
    expect(
      orderInputSchema.safeParse({ ...valid, phone: "1".repeat(21) }).success,
    ).toBe(false);
  });

  it("refuses an empty cart and more than 50 lines", () => {
    expect(orderInputSchema.safeParse({ ...valid, lines: [] }).success).toBe(false);
    const line = valid.lines[0];
    expect(
      orderInputSchema.safeParse({ ...valid, lines: Array(51).fill(line) }).success,
    ).toBe(false);
    expect(
      orderInputSchema.safeParse({ ...valid, lines: Array(50).fill(line) }).success,
    ).toBe(true);
  });

  it("refuses a bad key, order type, or quantity", () => {
    expect(orderInputSchema.safeParse({ ...valid, idempotencyKey: "x" }).success).toBe(
      false,
    );
    expect(orderInputSchema.safeParse({ ...valid, orderType: "delivery" }).success).toBe(
      false,
    );
    const lines = [{ ...valid.lines[0], quantity: 21 }];
    expect(orderInputSchema.safeParse({ ...valid, lines }).success).toBe(false);
  });
});

describe("missingFields (AC2.6)", () => {
  it("lists empty or blank fields", () => {
    expect(missingFields({ firstName: "", familyName: "  ", phone: "1" })).toEqual([
      "firstName",
      "familyName",
    ]);
  });

  it("is empty when all are filled", () => {
    expect(missingFields({ firstName: "أ", familyName: "ب", phone: "1" })).toEqual([]);
  });
});
