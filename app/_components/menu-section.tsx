import { connection } from "next/server";

import type { MenuCategoryView } from "@/lib/domain/menu-view";
import { formatPrice } from "@/lib/domain/money";
import { getMenu } from "@/lib/menu/read";

import { AddToCartButton } from "./add-to-cart-button";

export async function MenuSection() {
  await connection(); // read at request time, never prerendered or cached

  let menu: MenuCategoryView[];
  try {
    menu = await getMenu();
  } catch {
    return (
      <p role="alert" className="text-red-700">
        تعذّر تحميل القائمة. حدّث الصفحة.
      </p>
    );
  }

  if (menu.length === 0) {
    return <p className="text-zinc-600">لا توجد أصناف متاحة حالياً</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      {menu.map((category) => (
        <section key={category.id} aria-labelledby={`category-${category.id}`}>
          <h2
            id={`category-${category.id}`}
            className="mb-3 text-xl font-bold text-start"
          >
            {category.name}
          </h2>
          <ul className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200">
            {category.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 p-4">
                <div className="flex flex-col gap-1">
                  <span className="font-medium">{item.name}</span>
                  {item.description && (
                    <span className="text-sm text-zinc-600">{item.description}</span>
                  )}
                  <span className="text-sm font-medium">
                    {formatPrice(item.price_agorot)}
                  </span>
                </div>
                <AddToCartButton
                  item={{
                    menuItemId: item.id,
                    name: item.name,
                    priceAgorot: item.price_agorot,
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
