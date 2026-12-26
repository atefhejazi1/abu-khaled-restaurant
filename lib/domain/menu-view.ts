// T3.4 Menu view for customers: available items only, by category
// (AC1.1, AC1.2). Copies only the fields the page needs.

import type { CategoryRow, MenuItemRow } from "@/lib/db/types";

export type MenuItemView = {
  id: number;
  name: string;
  description: string | null;
  price_agorot: number;
};

export type MenuCategoryView = {
  id: number;
  name: string;
  items: MenuItemView[];
};

export function toMenuView(
  categories: readonly CategoryRow[],
  items: readonly MenuItemRow[],
): MenuCategoryView[] {
  return [...categories]
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: items
        .filter((item) => item.category_id === category.id && item.is_available)
        .sort((a, b) => a.id - b.id)
        .map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price_agorot: item.price_agorot,
        })),
    }))
    .filter((category) => category.items.length > 0);
}
