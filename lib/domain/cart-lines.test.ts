import { describe, expect, it } from "vitest";

import { combinedQuantity } from "./cart";
import {
  addItem,
  decrease,
  increase,
  itemCount,
  removeLine,
  setNote,
  type CartItemLine,
} from "./cart-lines";

const kebab = { menuItemId: 2, name: "كباب", priceAgorot: 5000 };
let next = 0;
const id = () => `line-${++next}`;

function addTimes(lines: CartItemLine[], times: number): CartItemLine[] {
  for (let i = 0; i < times; i++) lines = addItem(lines, kebab, id()).lines;
  return lines;
}

describe("addItem", () => {
  it("adds to the line without a note", () => {
    const lines = addTimes([], 3);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(3);
  });

  it("opens a new line once the existing line has a note", () => {
    let lines = addTimes([], 2);
    lines = setNote(lines, lines[0].lineId, "بدون بصل");
    lines = addItem(lines, kebab, id()).lines;
    expect(lines.map((l) => [l.quantity, l.note])).toEqual([
      [2, "بدون بصل"],
      [1, null],
    ]);
  });
});

describe("AC2.2: limit of 20 across two lines", () => {
  function twoLines(first: number, second: number): CartItemLine[] {
    let lines = addTimes([], first);
    lines = setNote(lines, lines[0].lineId, "حار");
    return addTimes(lines, second);
  }

  it("allows 20 across two lines", () => {
    const lines = twoLines(12, 8);
    expect(lines).toHaveLength(2);
    expect(combinedQuantity(lines, kebab.menuItemId)).toBe(20);
  });

  it("refuses the 21st with add", () => {
    const result = addItem(twoLines(12, 8), kebab, id());
    expect(result.changed).toBe(false);
    expect(combinedQuantity(result.lines, kebab.menuItemId)).toBe(20);
  });

  it("refuses the 21st with + on either line", () => {
    const lines = twoLines(12, 8);
    for (const line of lines) {
      const result = increase(lines, line.lineId);
      expect(result.changed).toBe(false);
      expect(combinedQuantity(result.lines, kebab.menuItemId)).toBe(20);
    }
  });

  it("allows + again after − on the other line", () => {
    let lines = twoLines(12, 8);
    lines = decrease(lines, lines[1].lineId);
    expect(increase(lines, lines[0].lineId).changed).toBe(true);
  });
});

describe("other changes", () => {
  it("decrease stops at 1", () => {
    const lines = addTimes([], 1);
    expect(decrease(lines, lines[0].lineId)[0].quantity).toBe(1);
  });

  it("a blank note becomes null, a long one is cut to 200", () => {
    const lines = addTimes([], 1);
    expect(setNote(lines, lines[0].lineId, "   ")[0].note).toBeNull();
    expect(setNote(lines, lines[0].lineId, "x".repeat(250))[0].note).toHaveLength(200);
  });

  it("removeLine and itemCount", () => {
    let lines = addTimes([], 2);
    lines = setNote(lines, lines[0].lineId, "أ");
    lines = addTimes(lines, 3);
    expect(itemCount(lines)).toBe(5);
    expect(itemCount(removeLine(lines, lines[0].lineId))).toBe(3);
  });
});
