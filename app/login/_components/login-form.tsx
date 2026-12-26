"use client";

import { useActionState } from "react";

import { Button, Field, Notice } from "@/app/_components/ui";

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
        <label htmlFor="email" className="font-bold">
          البريد الإلكتروني
        </label>
        <Field
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          className="text-end"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="font-bold">
          كلمة المرور
        </label>
        <Field
          id="password"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          className="text-end"
        />
      </div>

      {error && <Notice>{MESSAGES[error]}</Notice>}

      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "جارٍ الدخول…" : "دخول"}
      </Button>
    </form>
  );
}
