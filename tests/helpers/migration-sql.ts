// Test helper: reads migration files so tests can compare their constraints
// and constants with lib/domain. Uses node:fs, so it lives outside lib/.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Reads a file from supabase/migrations/. */
export function readMigration(fileName: string): string {
  return readFileSync(
    fileURLToPath(
      new URL(`../../supabase/migrations/${fileName}`, import.meta.url),
    ),
    "utf8",
  );
}

export function readTablesMigration(): string {
  return readMigration("20261226000001_tables.sql");
}

/** Body of `constraint <name> check (...)`, up to the next constraint or `);`. */
export function constraintBody(sql: string, name: string): string {
  const match = new RegExp(
    `constraint\\s+${name}\\s+check\\s*\\(([\\s\\S]*?)\\)\\s*(?:,|\\n\\);)`,
  ).exec(sql);
  if (!match) throw new Error(`constraint ${name} not found`);
  return match[1];
}

/** Quoted values in a constraint, e.g. `status in ('a', 'b')` → ["a", "b"]. */
export function quotedValues(body: string): string[] {
  return [...body.matchAll(/'([^']*)'/g)].map((m) => m[1]).filter(Boolean);
}

/** N from `char_length(...) <= N`. */
export function maxLength(body: string): number {
  const match = /char_length\([^)]*\)\s*<=\s*(\d+)/.exec(body);
  if (!match) throw new Error("no char_length limit in constraint");
  return Number(match[1]);
}
