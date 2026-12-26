// T3.1 Cart and price rules. Plain functions, money in integer agorot.

import { LARGE_ORDER_THRESHOLD_AGOROT, MAX_ITEM_QUANTITY } from "./limits";

export type CartLine = {
  menuItemId: number;
  quantity: number;
  note: string | null;
  /** The price the customer saw, in agorot. */
  priceAgorot: number;
};

export type PriceChange = {
  menuItemId: number;
  seenPriceAgorot: number;
  currentPriceAgorot: number;
};

export function lineTotal(line: Pick<CartLine, "quantity" | "priceAgorot">): number {
  return line.priceAgorot * line.quantity;
}

export function orderTotal(
  lines: readonly Pick<CartLine, "quantity" | "priceAgorot">[],
): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

/** Quantity of one item across all lines, whatever their notes (D15). */
export function combinedQuantity(
  lines: readonly Pick<CartLine, "menuItemId" | "quantity">[],
  menuItemId: number,
): number {
  return lines
    .filter((line) => line.menuItemId === menuItemId)
    .reduce((sum, line) => sum + line.quantity, 0);
}

/** Whether `amount` more of the item still fits the limit of 20 (AC2.2). */
export function canAddQuantity(
  lines: readonly Pick<CartLine, "menuItemId" | "quantity">[],
  menuItemId: number,
  amount = 1,
): boolean {
  return (
    Number.isInteger(amount) &&
    amount >= 1 &&
    combinedQuantity(lines, menuItemId) + amount <= MAX_ITEM_QUANTITY
  );
}

/** Items whose combined quantity is above 20, sorted by id (AC2.2). */
export function exceededItems(
  lines: readonly Pick<CartLine, "menuItemId" | "quantity">[],
): number[] {
  const ids = [...new Set(lines.map((line) => line.menuItemId))];
  return ids
    .filter((id) => combinedQuantity(lines, id) > MAX_ITEM_QUANTITY)
    .sort((a, b) => a - b);
}

/** Above 200 shekels only; exactly 200 is not large (AC7.5, AC7.6). */
export function isLargeOrder(totalAgorot: number): boolean {
  return totalAgorot > LARGE_ORDER_THRESHOLD_AGOROT;
}

/**
 * Items whose current price differs from the one the customer saw (AC2.4).
 * One entry per item, sorted by id. Items missing from `currentPrices`
 * (hidden or unknown) are left out; they are handled as unavailable.
 */
export function changedPrices(
  lines: readonly Pick<CartLine, "menuItemId" | "priceAgorot">[],
  currentPrices: ReadonlyMap<number, number>,
): PriceChange[] {
  const changes = new Map<number, PriceChange>();
  for (const line of lines) {
    const current = currentPrices.get(line.menuItemId);
    if (current === undefined || current === line.priceAgorot) continue;
    if (!changes.has(line.menuItemId)) {
      changes.set(line.menuItemId, {
        menuItemId: line.menuItemId,
        seenPriceAgorot: line.priceAgorot,
        currentPriceAgorot: current,
      });
    }
  }
  return [...changes.values()].sort((a, b) => a.menuItemId - b.menuItemId);
}
