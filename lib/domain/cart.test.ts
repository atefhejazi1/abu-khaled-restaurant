import { describe, expect, it } from "vitest";

import {
  canAddQuantity,
  changedPrices,
  combinedQuantity,
  exceededItems,
  isLargeOrder,
  orderTotal,
  type CartLine,
} from "./cart";

const line = (
  menuItemId: number,
  quantity: number,
  priceAgorot = 1000,
  note: string | null = null,
): CartLine => ({ menuItemId, quantity, note, priceAgorot });

describe("orderTotal", () => {
  it("adds price times quantity over all lines, in agorot", () => {
    expect(orderTotal([line(1, 2, 4500), line(2, 3, 1200)])).toBe(12600);
  });

  it("is 0 for an empty cart", () => {
    expect(orderTotal([])).toBe(0);
  });
});

describe("combined quantity limit (AC2.2, D15)", () => {
  const twoLines = [line(1, 12, 1000, "بدون بصل"), line(1, 8, 1000, "حار")];

  it("adds the same item across lines with different notes", () => {
    expect(combinedQuantity(twoLines, 1)).toBe(20);
  });

  it("20 across two lines is allowed", () => {
    expect(exceededItems(twoLines)).toEqual([]);
  });

  it("21 across two lines is over the limit", () => {
    const lines = [line(1, 12, 1000, "بدون بصل"), line(1, 9, 1000, "حار")];
    expect(exceededItems(lines)).toEqual([1]);
  });

  it("cannot add one more once two lines reach 20", () => {
    expect(canAddQuantity(twoLines, 1)).toBe(false);
  });

  it("can add up to 20 exactly", () => {
    const lines = [line(1, 12), line(1, 7)];
    expect(canAddQuantity(lines, 1, 1)).toBe(true);
    expect(canAddQuantity(lines, 1, 2)).toBe(false);
  });

  it("other items do not count toward the limit", () => {
    const lines = [line(1, 20), line(2, 5)];
    expect(canAddQuantity(lines, 2, 15)).toBe(true);
    expect(exceededItems(lines)).toEqual([]);
  });

  it("rejects zero, negative, and fractional amounts", () => {
    expect(canAddQuantity([], 1, 0)).toBe(false);
    expect(canAddQuantity([], 1, -1)).toBe(false);
    expect(canAddQuantity([], 1, 1.5)).toBe(false);
  });
});

describe("large order (AC7.5, AC7.6)", () => {
  it("exactly 200 shekels is not large", () => {
    expect(isLargeOrder(20000)).toBe(false);
  });

  it("just above 200 shekels is large", () => {
    expect(isLargeOrder(20001)).toBe(true);
  });

  it("works on a real cart total", () => {
    expect(isLargeOrder(orderTotal([line(1, 2, 9500), line(2, 1, 1000)]))).toBe(
      false,
    ); // 200.00
    expect(isLargeOrder(orderTotal([line(1, 2, 9500), line(2, 1, 1001)]))).toBe(
      true,
    ); // 200.01
  });
});

describe("changed prices (AC2.4)", () => {
  it("reports an item whose price changed", () => {
    const current = new Map([
      [1, 5000],
      [2, 1200],
    ]);
    expect(changedPrices([line(1, 1, 4500), line(2, 1, 1200)], current)).toEqual([
      { menuItemId: 1, seenPriceAgorot: 4500, currentPriceAgorot: 5000 },
    ]);
  });

  it("reports nothing when all prices match", () => {
    expect(changedPrices([line(1, 1, 4500)], new Map([[1, 4500]]))).toEqual([]);
  });

  it("reports an item once even on two lines", () => {
    const lines = [line(1, 1, 4500, "أ"), line(1, 2, 4500, "ب")];
    expect(changedPrices(lines, new Map([[1, 4000]]))).toHaveLength(1);
  });

  it("leaves out items with no current price (hidden or unknown)", () => {
    expect(changedPrices([line(9, 1, 4500)], new Map())).toEqual([]);
  });
});
