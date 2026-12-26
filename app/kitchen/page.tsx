import { Suspense } from "react";

import { NoAccess } from "@/app/_components/no-access";
import { StaffHeader } from "@/app/_components/staff-header";
import { requireStaffPage } from "@/lib/access/staff";
import type { KitchenOrderView } from "@/lib/domain/order-views";
import { getKitchenOrders } from "@/lib/orders/kitchen";

import { KitchenBoard } from "./_components/kitchen-board";

export default function KitchenPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <Suspense fallback={<div aria-busy="true" className="h-40" />}>
        <KitchenGate />
      </Suspense>
    </main>
  );
}

async function KitchenGate() {
  const staff = await requireStaffPage(["kitchen"]); // AC12.1, AC12.3, AC12.5
  if (!staff) return <NoAccess />;

  let initial: KitchenOrderView[] = [];
  try {
    initial = await getKitchenOrders();
  } catch {
    // The board shows the error and keeps polling.
  }

  return (
    <>
      <StaffHeader title="طلبات المطبخ" />
      <KitchenBoard initial={initial} />
    </>
  );
}
