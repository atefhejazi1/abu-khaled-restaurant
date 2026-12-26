import { Suspense } from "react";

import { NoAccess } from "@/app/_components/no-access";
import { StaffHeader } from "@/app/_components/staff-header";
import { requireStaffPage } from "@/lib/access/staff";

export default function ManagerOrdersPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
      <Suspense fallback={<div aria-busy="true" className="h-40" />}>
        <ManagerGate />
      </Suspense>
    </main>
  );
}

async function ManagerGate() {
  const staff = await requireStaffPage(["manager"]); // AC12.1, AC12.3, AC12.5
  if (!staff) return <NoAccess />;

  return <StaffHeader title="طلبات المدير" />; // orders come in T3.17
}
