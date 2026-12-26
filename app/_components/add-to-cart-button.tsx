"use client";

import { useState } from "react";

import { addItem, type AddableItem } from "@/lib/domain/cart-lines";

import { newLineId, setCartLines, useCartLines } from "./cart-store";
import { Button } from "./ui";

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
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button onClick={onAdd} className="min-w-20">
        أضف
      </Button>
      {limitReached && (
        <p role="alert" className="max-w-40 text-end text-xs text-danger-dark">
          {MAX_QUANTITY_MESSAGE}
        </p>
      )}
    </div>
  );
}
