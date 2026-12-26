import type { NextRequest } from "next/server";

import { refreshSessionInProxy } from "@/lib/supabase/session";

// Refreshes staff session cookies only. This is NOT a permission check:
// every staff page, action, and route calls lib/access/staff.ts itself.
export async function proxy(request: NextRequest) {
  return refreshSessionInProxy(request);
}

export const config = {
  matcher: ["/kitchen/:path*", "/manager/:path*", "/login"],
};
