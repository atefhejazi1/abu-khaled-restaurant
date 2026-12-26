"use client";

import { useState } from "react";

import { addItem, type AddableItem } from "@/lib/domain/cart-lines";

import { newLineId, setCartLines, useCartLines } from "./cart-store";

export const MAX_QUANTITY_MESSAGE = "الحد الأقصى 20 من هذا الصنف في الطلب الواحد";

export function AddToCartButton({ item }: { item: AddableItem }) {
  const lines = useCartLines();
  const [limitReached, setLimitReached] = useState(false);

  function onAdd() {
    const result = addItem(lines, item, newLineId());
    if (result.changed) {
      setCartLines(result.lines);
      setLimitReached(false);
    } else {
      setLimitReached(true); // AC2.2: refuse and state the maximum
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onAdd}
        className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white active:bg-emerald-800"
      >
        أضف
      </button>
      {limitReached && (
        <p role="alert" className="text-end text-xs text-red-700">
          {MAX_QUANTITY_MESSAGE}
        </p>
      )}
    </div>
  );
}
