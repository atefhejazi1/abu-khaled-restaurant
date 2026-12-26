"use server";

import { redirect } from "next/navigation";

import { logIn, type LoginResult } from "@/lib/access/login";

export type LoginState = Extract<LoginResult, { ok: false }>["error"] | null;

export async function loginAction(_previous: LoginState, form: FormData): Promise<LoginState> {
  const result = await logIn({ email: form.get("email"), password: form.get("password") });
  if (!result.ok) return result.error;
  redirect(result.role === "kitchen" ? "/kitchen" : "/manager/orders");
}
