import { requireStaff } from "@/lib/access/staff";
import { getKitchenOrders } from "@/lib/orders/kitchen";

const NO_STORE = { "Cache-Control": "no-store" };

/** T3.12 Kitchen polling. Kitchen accounts only; kitchen fields only. */
export async function GET() {
  const access = await requireStaff(["kitchen"]); // AC12.1, AC12.3, AC12.5
  if (!access.ok) {
    return Response.json({ error: "unauthorized" }, { status: access.status, headers: NO_STORE });
  }
  try {
    return Response.json(await getKitchenOrders(), { headers: NO_STORE });
  } catch {
    return Response.json({ error: "error" }, { status: 500, headers: NO_STORE });
  }
}
