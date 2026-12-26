"use client";

import { useEffect, useState } from "react";

import { LARGE_ORDER_CUSTOMER_MESSAGE, ORDER_TYPE_LABELS } from "@/lib/domain/labels";
import { formatPrice } from "@/lib/domain/money";
import type { CustomerOrderView } from "@/lib/domain/order-views";
import { isFinalStatus } from "@/lib/domain/status-rules";

const POLL_MS = 3000;

/**
 * T3.10 Refreshes every 3 seconds, one request at a time. Pauses while the
 * tab is in the background, refreshes at once on return, and stops at a
 * final status (AC3.1, D32). On a failed request the last state stays.
 */
export function LiveOrder({ token, initial }: { token: string; initial: CustomerOrderView }) {
  const [view, setView] = useState(initial);
  const final = isFinalStatus(view.status);

  useEffect(() => {
    if (final) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let inFlight = false;

    const schedule = () => {
      clearTimeout(timer);
      if (!stopped && !document.hidden) timer = setTimeout(poll, POLL_MS);
    };

    async function poll() {
      if (stopped || inFlight || document.hidden) return;
      inFlight = true;
      try {
        const response = await fetch(`/api/track/${token}`, { cache: "no-store" });
        if (response.ok && !stopped) setView((await response.json()) as CustomerOrderView);
      } catch {
        // Offline for a moment: keep the last known state and try again.
      } finally {
        inFlight = false;
        schedule();
      }
    }

    const onVisibility = () => {
      clearTimeout(timer);
      if (!document.hidden) void poll(); // back in front: refresh at once
    };

    document.addEventListener("visibilitychange", onVisibility);
    schedule();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [token, final]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-start text-2xl font-bold">طلب رقم {view.order_number}</h1>
        <p className="text-zinc-600">{ORDER_TYPE_LABELS[view.order_type]}</p>
      </div>

      <div aria-live="polite" className="rounded-xl border border-zinc-200 p-4">
        <p className="text-lg">
          حالة الطلب: <span className="font-bold">{view.status_label}</span>
        </p>
        {view.cancel_reason_text && (
          <p className="mt-1">سبب الإلغاء: {view.cancel_reason_text}</p>
        )}
      </div>

      {view.is_large_order && (
        <p className="rounded-xl bg-amber-50 p-4 text-amber-900">
          {LARGE_ORDER_CUSTOMER_MESSAGE}
        </p>
      )}

      <ul className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200">
        {view.items.map((item, index) => (
          <li key={index} className="flex justify-between gap-3 p-3 text-sm">
            <span>
              {item.item_name} × {item.quantity}
              {item.note && <span className="block text-zinc-600">{item.note}</span>}
            </span>
            <span>{formatPrice(item.unit_price_agorot * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className="flex justify-between text-lg font-bold">
        <span>المجموع</span>
        <span>{formatPrice(view.total_agorot)}</span>
      </div>

      <p className="text-sm text-zinc-600">احفظ رابط هذه الصفحة لمتابعة طلبك</p>
    </div>
  );
}
