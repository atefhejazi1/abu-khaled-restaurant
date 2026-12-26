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
import { Button, Card, Field, buttonClass } from "./ui";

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
        <h2 id="cart-heading" className="mb-3 text-start text-xl font-bold">
          السلة
        </h2>

        {lines.length === 0 ? (
          <Card>
            <p className="text-muted">السلة فارغة</p>
          </Card>
        ) : (
          <Card className="flex flex-col gap-4">
            <ul className="flex flex-col divide-y divide-line">
              {lines.map((line) => (
                <li key={line.lineId} className="flex flex-col gap-3 py-3 first:pt-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold">{line.name}</span>
                    <span className="font-bold">
                      {formatPrice(line.priceAgorot * line.quantity)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant="secondary"
                      aria-label="زيادة"
                      onClick={() => onIncrease(line.lineId)}
                      className="w-11 px-0 text-xl"
                    >
                      +
                    </Button>
                    <span className="min-w-6 text-center text-lg font-bold tabular-nums">
                      {line.quantity}
                    </span>
                    <Button
                      variant="secondary"
                      aria-label="إنقاص"
                      onClick={() => {
                        setCartLines(decrease(lines, line.lineId));
                        setLimitLineId(null);
                      }}
                      disabled={line.quantity <= 1}
                      className="w-11 px-0 text-xl"
                    >
                      −
                    </Button>
                    <button
                      type="button"
                      onClick={() => setCartLines(removeLine(lines, line.lineId))}
                      className="ms-auto inline-flex min-h-11 items-center px-2 font-medium text-danger-dark underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                    >
                      حذف
                    </button>
                  </div>

                  {limitLineId === line.lineId && (
                    <p role="alert" className="text-sm text-danger-dark">
                      {MAX_QUANTITY_MESSAGE}
                    </p>
                  )}

                  <Field
                    type="text"
                    value={line.note ?? ""}
                    onChange={(event) =>
                      setCartLines(setNote(lines, line.lineId, event.target.value))
                    }
                    maxLength={TEXT_LIMITS.itemNote}
                    placeholder="ملاحظة (اختياري)"
                    aria-label="ملاحظة (اختياري)"
                  />
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-line pt-3 text-xl font-bold">
              <span>المجموع</span>
              <span>{formatPrice(total)}</span>
            </div>

            <Link href="/checkout" className={buttonClass({ size: "lg", block: true })}>
              متابعة الطلب
            </Link>
          </Card>
        )}
      </section>

      {count > 0 && (
        <a
          href="#cart"
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-14 max-w-[38rem] items-center justify-between rounded-2xl bg-ink px-5 text-lg font-bold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          <span>عرض السلة ({count})</span>
          <span>{formatPrice(total)}</span>
        </a>
      )}
    </>
  );
}
