import { LogoutButton } from "./logout-button";
import { Card } from "./ui";

/** AC12.3: shown instead of any data when the role may not open the page. */
export function NoAccess() {
  return (
    <Card className="flex flex-col items-start gap-4">
      <p role="alert" className="text-lg font-bold text-danger-dark">
        لا تملك صلاحية لفتح هذه الصفحة
      </p>
      <LogoutButton />
    </Card>
  );
}
