import { Suspense } from "react";

import { Cart } from "./_components/cart";
import { MenuSection } from "./_components/menu-section";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 pt-6 pb-24">
      <h1 className="mb-6 text-start text-2xl font-bold">مطعم أبو خالد</h1>
      <Suspense fallback={<p className="text-zinc-600">جارٍ تحميل القائمة…</p>}>
        <MenuSection />
      </Suspense>
      <Cart />
    </main>
  );
}
