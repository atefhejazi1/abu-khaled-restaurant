// Input limits shared by the database and the Zod schemas (Stage 3).
// Must match the check constraints in
// supabase/migrations/20261226000001_tables.sql (limits.test.ts checks this).
// Plain module: no database or Next.js imports.

/** At most this many of one item per order, added across lines (AC2.2, D15). */
export const MAX_ITEM_QUANTITY = 20;

/** Maximum lengths in characters. Every text must also be non-empty. */
export const TEXT_LIMITS = {
  categoryName: 50,
  itemName: 100,
  itemDescription: 300,
  customerFirstName: 50,
  customerFamilyName: 50,
  customerPhone: 20,
  itemNote: 200,
} as const;

/**
 * Large order: total strictly above 200 shekels (20000 agorot). Exactly 200
 * is not large (design.md section 8, AC7.5, AC7.6).
 */
export const LARGE_ORDER_THRESHOLD_AGOROT = 20_000;

/** Largest number of cart lines the server accepts in one order. */
export const MAX_ORDER_LINES = 50;
