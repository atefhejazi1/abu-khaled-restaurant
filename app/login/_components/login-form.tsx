"use client";

import { useActionState } from "react";

import { loginAction, type LoginState } from "../actions";

const MESSAGES: Record<NonNullable<LoginState>, string> = {
  invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  disabled: "هذا الحساب موقوف. تواصل مع المدير.",
  no_role: "هذا الحساب بلا صلاحية. تواصل مع المدير.",
  error: "حدث خطأ. حاول مرة أخرى.",
};

export function LoginForm() {
  const [error, action, pending] = useActionState(loginAction, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="font-medium">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-end"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="font-medium">
          كلمة المرور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-end"
        />
      </div>

      {error && (
        <p role="alert" className="text-red-700">
          {MESSAGES[error]}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white disabled:opacity-60"
      >
        {pending ? "جارٍ الدخول…" : "دخول"}
      </button>
    </form>
  );
}
