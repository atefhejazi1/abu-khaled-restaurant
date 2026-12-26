import { connection } from "next/server";

import type { MenuCategoryView } from "@/lib/domain/menu-view";
import { formatPrice } from "@/lib/domain/money";
import { getMenu } from "@/lib/menu/read";

import { AddToCartButton } from "./add-to-cart-button";
import { Card, Notice } from "./ui";

export async function MenuSection() {
  await connection(); // read at request time, never prerendered or cached

  let menu: MenuCategoryView[];
  try {
    menu = await getMenu();
  } catch {
    return <Notice>تعذّر تحميل القائمة. حدّث الصفحة.</Notice>;
  }

  if (menu.length === 0) {
    return <p className="text-muted">لا توجد أصناف متاحة حالياً</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Category chips: scroll sideways, stay on top while scrolling. */}
      <nav className="sticky top-0 z-10 -mx-4 bg-bg/95 px-4 py-2 backdrop-blur">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {menu.map((category) => (
            <li key={category.id} className="shrink-0">
              <a
                href={`#category-${category.id}`}
                className="inline-flex min-h-11 items-center rounded-full border-2 border-line bg-surface px-4 font-medium text-ink hover:border-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
              >
                {category.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {menu.map((category) => (
        <section
          key={category.id}
          id={`category-${category.id}`}
          aria-labelledby={`category-heading-${category.id}`}
          className="scroll-mt-20"
        >
          <h2
            id={`category-heading-${category.id}`}
            className="mb-3 text-start text-xl font-bold"
          >
            {category.name}
          </h2>
          <ul className="flex flex-col gap-3">
            {category.items.map((item) => (
              <Card as="li" key={item.id} className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-lg font-bold">{item.name}</span>
                  {item.description && (
                    <span className="text-sm text-muted">{item.description}</span>
                  )}
                  <span className="mt-1 text-lg font-bold text-ember">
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
              </Card>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
