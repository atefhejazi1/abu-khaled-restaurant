import { LogoutButton } from "./logout-button";

export function StaffHeader({ title }: { title: string }) {
  return (
    <header className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-4">
      <h1 className="text-start text-3xl font-bold">{title}</h1>
      <LogoutButton />
    </header>
  );
}
