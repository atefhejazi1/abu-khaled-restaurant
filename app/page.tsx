import { Suspense } from "react";

import { Cart } from "./_components/cart";
import { MenuSection } from "./_components/menu-section";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 pt-6 pb-32">
      <h1 className="mb-4 text-start text-3xl font-bold">مطعم أبو خالد</h1>
      <Suspense fallback={<p className="text-muted">جارٍ تحميل القائمة…</p>}>
        "HI IIIIIIIIII"
        <MenuSection />
      </Suspense>
      <Cart />
    </main>
  );
}
