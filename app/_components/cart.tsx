"use client";

import Link from "next/link";
import { useState } from "react";

import { orderTotal } from "@/lib/domain/cart";
import {
  decrease,
  increase,
  itemCount,
  removeLine,
  setNote,
} from "@/lib/domain/cart-lines";
import { TEXT_LIMITS } from "@/lib/domain/limits";
import { formatPrice } from "@/lib/domain/money";

import { MAX_QUANTITY_MESSAGE } from "./add-to-cart-button";
import { setCartLines, useCartLines } from "./cart-store";

export function Cart() {
  const lines = useCartLines();
  const [limitLineId, setLimitLineId] = useState<string | null>(null);
  const count = itemCount(lines);
  const total = orderTotal(lines);

  function onIncrease(lineId: string) {
    const result = increase(lines, lineId);
    if (result.changed) {
      setCartLines(result.lines);
      setLimitLineId(null);
    } else {
      setLimitLineId(lineId); // AC2.2
    }
  }

  return (
    <>
      <section id="cart" aria-labelledby="cart-heading" className="mt-10 scroll-mt-4">
        <h2 id="cart-heading" className="mb-3 text-xl font-bold text-start">
          السلة
        </h2>

        {lines.length === 0 ? (
          <p className="text-zinc-600">السلة فارغة</p>
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200">
              {lines.map((line) => (
                <li key={line.lineId} className="flex flex-col gap-2 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{line.name}</span>
                    <span className="text-sm">
                      {formatPrice(line.priceAgorot * line.quantity)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="زيادة"
                      onClick={() => onIncrease(line.lineId)}
                      className="size-9 rounded-lg border border-zinc-300 text-lg"
                    >
                      +
                    </button>
                    <span className="min-w-6 text-center tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="إنقاص"
                      onClick={() => {
                        setCartLines(decrease(lines, line.lineId));
                        setLimitLineId(null);
                      }}
                      disabled={line.quantity <= 1}
                      className="size-9 rounded-lg border border-zinc-300 text-lg disabled:opacity-40"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setCartLines(removeLine(lines, line.lineId))}
                      className="ms-auto text-sm text-red-700 underline"
                    >
                      حذف
                    </button>
                  </div>

                  {limitLineId === line.lineId && (
                    <p role="alert" className="text-xs text-red-700">
                      {MAX_QUANTITY_MESSAGE}
                    </p>
                  )}

                  <input
                    type="text"
                    value={line.note ?? ""}
                    onChange={(event) =>
                      setCartLines(setNote(lines, line.lineId, event.target.value))
                    }
                    maxLength={TEXT_LIMITS.itemNote}
                    placeholder="ملاحظة (اختياري)"
                    aria-label="ملاحظة (اختياري)"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between text-lg font-bold">
              <span>المجموع</span>
              <span>{formatPrice(total)}</span>
            </div>

            <Link
              href="/checkout"
              className="rounded-xl bg-emerald-700 px-4 py-3 text-center font-bold text-white active:bg-emerald-800"
            >
              متابعة الطلب
            </Link>
          </div>
        )}
      </section>

      {count > 0 && (
        <a
          href="#cart"
          className="fixed inset-x-4 bottom-4 mx-auto flex max-w-screen-sm items-center justify-between rounded-xl bg-zinc-900 px-4 py-3 font-medium text-white shadow-lg"
        >
          <span>عرض السلة ({count})</span>
          <span>{formatPrice(total)}</span>
        </a>
      )}
    </>
  );
}
