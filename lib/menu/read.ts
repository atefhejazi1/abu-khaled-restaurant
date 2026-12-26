import "server-only";

import type { CategoryRow, MenuItemRow } from "@/lib/db/types";
import { toMenuView, type MenuCategoryView } from "@/lib/domain/menu-view";
import { getAdminClient } from "@/lib/supabase/admin";

/**
 * Customer menu: available items by category (AC1.1, AC1.2). Never cached:
 * call it only at request time (after `connection()`).
 */
export async function getMenu(): Promise<MenuCategoryView[]> {
  const db = getAdminClient();

  const [categories, items] = await Promise.all([
    db.from("categories").select("id, name, sort_order"),
    db
      .from("menu_items")
      .select("id, category_id, name, description, price_agorot, is_available")
      .eq("is_available", true),
  ]);

  if (categories.error || items.error) {
    throw new Error("Could not read the menu");
  }

  return toMenuView(
    categories.data as CategoryRow[],
    items.data as MenuItemRow[],
  );
}
