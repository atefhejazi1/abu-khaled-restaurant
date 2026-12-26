"use client";

import { useEffect, useState } from "react";

import { Card, Notice } from "@/app/_components/ui";
import {
  LARGE_ORDER_CUSTOMER_MESSAGE,
  ORDER_TYPE_LABELS,
  STATUS_LABELS,
} from "@/lib/domain/labels";
import { formatPrice } from "@/lib/domain/money";
import type { OrderStatus } from "@/lib/domain/order";
import type { CustomerOrderView } from "@/lib/domain/order-views";
import { isFinalStatus } from "@/lib/domain/status-rules";

const POLL_MS = 3000;
const STEPS: OrderStatus[] = ["new", "preparing", "ready", "delivered"];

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

  const cancelled = view.status === "cancelled";
  const current = STEPS.indexOf(view.status);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-start text-3xl font-bold">طلب رقم {view.order_number}</h1>
        <span className="text-muted">{ORDER_TYPE_LABELS[view.order_type]}</span>
      </div>

      <Card className="flex flex-col gap-4">
        <p aria-live="polite" className="text-lg">
          حالة الطلب: <span className="font-bold">{view.status_label}</span>
        </p>

        {cancelled ? (
          view.cancel_reason_text && (
            <Notice>سبب الإلغاء: {view.cancel_reason_text}</Notice>
          )
        ) : (
          // 4-step progress line. Done steps green, current ember, later grey.
          <ol className="grid grid-cols-4 gap-2">
            {STEPS.map((step, index) => {
              const done = index < current || view.status === "delivered";
              const active = index === current && view.status !== "delivered";
              return (
                <li
                  key={step}
                  aria-current={index === current ? "step" : undefined}
                  className="flex flex-col gap-2"
                >
                  <span
                    className={`block rounded-full ${
                      done ? "h-2 bg-success" : active ? "h-3 bg-ember" : "h-2 bg-line"
                    }`}
                  />
                  <span
                    className={`text-center text-sm ${
                      active
                        ? "font-bold text-ember-dark"
                        : done
                          ? "font-medium text-success-dark"
                          : "text-muted"
                    }`}
                  >
                    {STATUS_LABELS[step]}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      {view.is_large_order && <Notice tone="accent">{LARGE_ORDER_CUSTOMER_MESSAGE}</Notice>}

      <Card className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y divide-line">
          {view.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-3 py-2 first:pt-0">
              <span>
                <span className="font-bold">{item.item_name}</span> × {item.quantity}
                {item.note && <span className="block text-sm text-muted">{item.note}</span>}
              </span>
              <span className="font-bold">
                {formatPrice(item.unit_price_agorot * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-line pt-3 text-xl font-bold">
          <span>المجموع</span>
          <span>{formatPrice(view.total_agorot)}</span>
        </div>
      </Card>

      <p className="text-sm text-muted">احفظ رابط هذه الصفحة لمتابعة طلبك</p>
    </div>
  );
}
