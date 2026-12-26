import "server-only";

import { z } from "zod";

import { STAFF_ROLES, type StaffRole } from "@/lib/domain/order";
import { getSessionAuth } from "@/lib/supabase/session";

import { checkAccount } from "./staff";

const loginSchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
});

export type LoginResult =
  | { ok: true; role: StaffRole }
  | { ok: false; error: "invalid" | "disabled" | "no_role" | "error" };

/** Staff login. Never logs the email or password. */
export async function logIn(raw: { email: unknown; password: unknown }): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const auth = await getSessionAuth();
  const { data, error } = await auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    if (error?.code === "user_banned") return { ok: false, error: "disabled" }; // AC12.5
    if (error?.code === "invalid_credentials" || error?.status === 400) {
      return { ok: false, error: "invalid" };
    }
    // Error class and code only: never the email, password, or keys.
    console.error("[login] signInWithPassword failed", {
      name: error?.name,
      code: error?.code,
      status: error?.status,
      message: error?.message, // Supabase text, never the key itself
    });
    return { ok: false, error: "error" };
  }

  // Same fresh check as every later request: banned or without a role
  // means no session is kept.
  const decision = await checkAccount(data.user.id, STAFF_ROLES);
  if (decision.kind === "ok") return { ok: true, role: decision.role };

  if (decision.kind === "anonymous") {
    console.error("[login] account lookup after login failed (see [access] line)");
  }
  await auth.signOut();
  return { ok: false, error: decision.kind === "disabled" ? "disabled" : decision.kind === "no_role" ? "no_role" : "error" };
}
