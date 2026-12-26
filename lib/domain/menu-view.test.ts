import { describe, expect, it } from "vitest";

import type { CategoryRow, MenuItemRow } from "@/lib/db/types";

import { toMenuView } from "./menu-view";

const categories: CategoryRow[] = [
  { id: 2, name: "مشروبات", sort_order: 2 },
  { id: 1, name: "مشاوي", sort_order: 1 },
  { id: 3, name: "فارغة", sort_order: 3 },
];

const item = (
  id: number,
  category_id: number,
  is_available = true,
  description: string | null = null,
): MenuItemRow => ({
  id,
  category_id,
  name: `صنف ${id}`,
  description,
  price_agorot: 1000 + id,
  is_available,
});

describe("toMenuView", () => {
  it("AC1.1: groups items by category in sort order, with name, price, and description", () => {
    const view = toMenuView(categories, [item(1, 1, true, "وصف"), item(2, 2)]);
    expect(view.map((c) => c.name)).toEqual(["مشاوي", "مشروبات"]);
    expect(view[0].items[0]).toEqual({
      id: 1,
      name: "صنف 1",
      description: "وصف",
      price_agorot: 1001,
    });
    expect(view[1].items[0].description).toBeNull();
  });

  it("AC1.2: a hidden item does not appear", () => {
    const view = toMenuView(categories, [item(1, 1), item(2, 1, false)]);
    expect(view[0].items.map((i) => i.id)).toEqual([1]);
  });

  it("leaves out a category with no available items", () => {
    const view = toMenuView(categories, [item(1, 1), item(2, 2, false)]);
    expect(view.map((c) => c.id)).toEqual([1]);
  });

  it("does not pass on is_available or category_id", () => {
    const [category] = toMenuView(categories, [item(1, 1)]);
    expect(category.items[0]).not.toHaveProperty("is_available");
    expect(category.items[0]).not.toHaveProperty("category_id");
  });
});
