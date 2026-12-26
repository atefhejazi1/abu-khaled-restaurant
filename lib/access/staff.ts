import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";

import { decideAccess, type AccessDecision } from "@/lib/domain/access";
import type { StaffRole } from "@/lib/domain/order";
import { getAdminClient } from "@/lib/supabase/admin";
import { getSessionAuth } from "@/lib/supabase/session";

export type Staff = { id: string; role: StaffRole };

/**
 * T3.11 The one access check for every staff page, action, and route.
 *
 * 1. Verify the session token with getClaims() (never trust getSession()).
 * 2. Read the account fresh from Supabase Auth with the secret key.
 * 3. Refuse a banned account (AC12.5): a still-valid token of a disabled
 *    account stops working at its next request, not when the token expires.
 * 4. Read the role from that fresh account's app_metadata (ADR-007).
 */
export async function checkStaff(
  allowed: readonly StaffRole[],
): Promise<{ decision: AccessDecision; userId: string | null }> {
  const auth = await getSessionAuth();
  const { data, error } = await auth.getClaims();
  const userId = !error && typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  if (!userId) return { decision: { kind: "anonymous" }, userId: null };

  return { decision: await checkAccount(userId, allowed), userId };
}

/** Steps 2 to 4 for a known user id. Also used right after login. */
export async function checkAccount(
  userId: string,
  allowed: readonly StaffRole[],
): Promise<AccessDecision> {
  const { data, error } = await getAdminClient().auth.admin.getUserById(userId);
  if (error || !data?.user) {
    // Error class and code only: never ids, emails, tokens, or keys.
    console.error("[access] getUserById failed", {
      name: error?.name,
      code: error?.code,
      status: error?.status,
      message: error?.message, // Supabase text, never the key itself
    });
    return { kind: "anonymous" }; // deleted or unreachable
  }
  return decideAccess(data.user, allowed, new Date());
}

/**
 * For pages. No valid account: go to /login (AC12.1). Wrong role: returns
 * null, and the page shows the no-access screen (AC12.3). Render no data
 * before this returns.
 */
export async function requireStaffPage(allowed: readonly StaffRole[]): Promise<Staff | null> {
  // Wait for the real request: the check reads the clock and must never run
  // during prerendering (Cache Components, blocking-prerender-current-time).
  await connection();
  const { decision, userId } = await checkStaff(allowed);
  if (decision.kind === "ok" && userId) return { id: userId, role: decision.role };
  if (decision.kind === "forbidden") return null;
  redirect("/login");
}

/** For server actions and route handlers: 401 or 403, nothing else. */
export async function requireStaff(
  allowed: readonly StaffRole[],
): Promise<{ ok: true; staff: Staff } | { ok: false; status: 401 | 403 }> {
  const { decision, userId } = await checkStaff(allowed);
  if (decision.kind === "ok" && userId) {
    return { ok: true, staff: { id: userId, role: decision.role } };
  }
  return { ok: false, status: decision.kind === "forbidden" ? 403 : 401 };
}

export async function signOutStaff(): Promise<void> {
  const auth = await getSessionAuth();
  await auth.signOut();
}
