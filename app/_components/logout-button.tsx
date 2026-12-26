import { logoutAction } from "./logout-actions";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="text-sm text-zinc-700 underline">
        تسجيل الخروج
      </button>
    </form>
  );
}
