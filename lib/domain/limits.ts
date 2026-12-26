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
