// T3.5 Cart changes as plain functions. Every increase goes through
// canAddQuantity, so the limit of 20 holds across lines (AC2.2, D15).

import { canAddQuantity, type CartLine } from "./cart";
import { TEXT_LIMITS } from "./limits";

export type CartItemLine = CartLine & {
  lineId: string;
  /** Name as shown when added; the server copies the real one. */
  name: string;
};

export type AddableItem = Pick<CartItemLine, "menuItemId" | "name" | "priceAgorot">;

export type CartChange = { lines: CartItemLine[]; changed: boolean };

/**
 * Adds one of the item: to its line without a note if there is one,
 * otherwise as a new line (so a line with a note keeps its own quantity).
 */
export function addItem(
  lines: readonly CartItemLine[],
  item: AddableItem,
  newLineId: string,
): CartChange {
  if (!canAddQuantity(lines, item.menuItemId)) {
    return { lines: [...lines], changed: false };
  }
  const plain = lines.find(
    (line) => line.menuItemId === item.menuItemId && line.note === null,
  );
  if (plain) {
    return {
      lines: lines.map((line) =>
        line === plain ? { ...line, quantity: line.quantity + 1 } : line,
      ),
      changed: true,
    };
  }
  return {
    lines: [
      ...lines,
      {
        lineId: newLineId,
        menuItemId: item.menuItemId,
        name: item.name,
        priceAgorot: item.priceAgorot,
        quantity: 1,
        note: null,
      },
    ],
    changed: true,
  };
}

export function increase(lines: readonly CartItemLine[], lineId: string): CartChange {
  const target = lines.find((line) => line.lineId === lineId);
  if (!target || !canAddQuantity(lines, target.menuItemId)) {
    return { lines: [...lines], changed: false };
  }
  return {
    lines: lines.map((line) =>
      line === target ? { ...line, quantity: line.quantity + 1 } : line,
    ),
    changed: true,
  };
}

/** Never below 1; use removeLine to delete. */
export function decrease(lines: readonly CartItemLine[], lineId: string): CartItemLine[] {
  return lines.map((line) =>
    line.lineId === lineId && line.quantity > 1
      ? { ...line, quantity: line.quantity - 1 }
      : line,
  );
}

/** A blank note becomes null. Cut to the note limit (200). */
export function setNote(
  lines: readonly CartItemLine[],
  lineId: string,
  note: string,
): CartItemLine[] {
  const value = note.trim() === "" ? null : note.slice(0, TEXT_LIMITS.itemNote);
  return lines.map((line) => (line.lineId === lineId ? { ...line, note: value } : line));
}

export function removeLine(lines: readonly CartItemLine[], lineId: string): CartItemLine[] {
  return lines.filter((line) => line.lineId !== lineId);
}

export function itemCount(lines: readonly Pick<CartLine, "quantity">[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}
