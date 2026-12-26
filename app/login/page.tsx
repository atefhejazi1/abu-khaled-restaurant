import { LoginForm } from "./_components/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-10">
      <h1 className="mb-6 text-start text-2xl font-bold">دخول الموظفين</h1>
      <LoginForm />
    </main>
  );
}
