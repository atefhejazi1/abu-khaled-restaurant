// T3.11 Access decision for a staff account, read fresh from Supabase Auth
// on every request (ADR-007, AC12.3, AC12.5). Plain function.
// The role comes from app_metadata only, never from user_metadata.

import { STAFF_ROLES, type StaffRole } from "./order";

/** The account fields this decision reads (Supabase Auth user). */
export type AccountSnapshot = {
  app_metadata?: Record<string, unknown> | null;
  banned_until?: string | null;
};

export type AccessDecision =
  | { kind: "anonymous" }
  | { kind: "disabled" }
  | { kind: "no_role" }
  | { kind: "forbidden"; role: StaffRole }
  | { kind: "ok"; role: StaffRole };

export function roleOf(account: AccountSnapshot): StaffRole | null {
  const role = account.app_metadata?.role;
  return STAFF_ROLES.find((r) => r === role) ?? null;
}

/** Banned until a future time. An unreadable date counts as disabled. */
export function isDisabled(account: AccountSnapshot, now: Date): boolean {
  if (!account.banned_until) return false;
  const until = Date.parse(account.banned_until);
  return Number.isNaN(until) || until > now.getTime();
}

export function decideAccess(
  account: AccountSnapshot | null,
  allowed: readonly StaffRole[],
  now: Date,
): AccessDecision {
  if (!account) return { kind: "anonymous" };
  if (isDisabled(account, now)) return { kind: "disabled" };
  const role = roleOf(account);
  if (!role) return { kind: "no_role" };
  if (!allowed.includes(role)) return { kind: "forbidden", role };
  return { kind: "ok", role };
}
