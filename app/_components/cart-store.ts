// Browser cart store backed by localStorage (key abu-khaled-cart-v1).
// Read through useSyncExternalStore: the server snapshot is an empty cart,
// so the server render and the first client render match; the stored cart
// appears right after hydration. Every storage access is in try/catch.

import { useSyncExternalStore } from "react";
import { z } from "zod";

import type { CartItemLine } from "@/lib/domain/cart-lines";
import { MAX_ITEM_QUANTITY, TEXT_LIMITS } from "@/lib/domain/limits";

const STORAGE_KEY = "abu-khaled-cart-v1";

const storedLinesSchema = z.array(
  z.object({
    lineId: z.string().min(1),
    menuItemId: z.number().int().positive(),
    name: z.string().min(1),
    priceAgorot: z.number().int().positive(),
    quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
    note: z.string().max(TEXT_LIMITS.itemNote).nullable(),
  }),
);

const EMPTY: CartItemLine[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedLines: CartItemLine[] = EMPTY;
/** True once a write failed (storage blocked): the cart lives in memory only. */
let memoryOnly = false;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): CartItemLine[] {
  if (memoryOnly) return cachedLines;
  const raw = readRaw();
  if (raw === cachedRaw) return cachedLines;
  cachedRaw = raw;
  if (raw === null) {
    cachedLines = EMPTY;
  } else {
    try {
      const parsed = storedLinesSchema.safeParse(JSON.parse(raw));
      cachedLines = parsed.success ? parsed.data : EMPTY; // damaged: start empty
    } catch {
      cachedLines = EMPTY;
    }
  }
  return cachedLines;
}

function getServerSnapshot(): CartItemLine[] {
  return EMPTY;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener(); // another tab changed the cart
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setCartLines(lines: CartItemLine[]): void {
  try {
    if (lines.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage blocked (private mode): keep the cart in memory for this page.
    memoryOnly = true;
    cachedLines = lines;
  }
  for (const listener of listeners) listener();
}

export function useCartLines(): CartItemLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function newLineId(): string {
  return crypto.randomUUID();
}
