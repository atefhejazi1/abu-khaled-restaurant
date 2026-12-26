import { Card } from "@/app/_components/ui";

import { LoginForm } from "./_components/login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm p-6">
        <p className="text-center text-3xl font-bold text-ember">مطعم أبو خالد</p>
        <h1 className="mt-1 mb-6 text-center text-lg font-bold text-muted">دخول الموظفين</h1>
        <LoginForm />
      </Card>
    </main>
  );
}
