import type { NextRequest } from "next/server";

import { getTrackedOrder } from "@/lib/orders/track";

const NO_STORE = { "Cache-Control": "no-store" };

/** T3.10 Customer polling: the customer view only, never cached. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/track/[token]">) {
  const { token } = await ctx.params;
  try {
    const view = await getTrackedOrder(token);
    if (!view) return Response.json({ error: "not_found" }, { status: 404, headers: NO_STORE });
    return Response.json(view, { headers: NO_STORE });
  } catch {
    return Response.json({ error: "error" }, { status: 500, headers: NO_STORE });
  }
}
