import { logoutAction } from "./logout-actions";
import { Button } from "./ui";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="secondary">
        تسجيل الخروج
      </Button>
    </form>
  );
}
