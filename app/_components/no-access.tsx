import { LogoutButton } from "./logout-button";

/** AC12.3: shown instead of any data when the role may not open the page. */
export function NoAccess() {
  return (
    <div className="flex flex-col gap-4">
      <p role="alert" className="text-lg text-red-700">
        لا تملك صلاحية لفتح هذه الصفحة
      </p>
      <LogoutButton />
    </div>
  );
}
