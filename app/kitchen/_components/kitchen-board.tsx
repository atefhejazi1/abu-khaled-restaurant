"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  KITCHEN_NEXT_ACTION_LABELS,
  LARGE_ORDER_BADGE,
  ORDER_TYPE_LABELS,
} from "@/lib/domain/labels";
import { formatPrice } from "@/lib/domain/money";
import type { KitchenOrderView } from "@/lib/domain/order-views";
import { formatOrderTime } from "@/lib/domain/time";

import { advanceOrderAction } from "../actions";

const POLL_MS = 3000;
const NOTICE_MS = 8000;
const ERROR_TEXT = "حدث خطأ. حاول مرة أخرى.";

type Notice = { orderNumber: number; text: string };

/**
 * Kitchen orders. Refreshes every 3 seconds and never pauses (D32); sound
 * and the offline warning come with T3.13. On a failed refresh the last
 * list stays.
 */
export function KitchenBoard({ initial }: { initial: KitchenOrderView[] }) {
  const [orders, setOrders] = useState(initial);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [pending, setPending] = useState<ReadonlySet<number>>(new Set());
  const [notices, setNotices] = useState<ReadonlyMap<number, Notice>>(new Map());
  const refreshRef = useRef<() => void>(() => {});
  const sendingRef = useRef(new Set<number>());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let inFlight = false;

    async function poll() {
      if (stopped || inFlight) return;
      inFlight = true;
      clearTimeout(timer);
      try {
        const response = await fetch("/api/kitchen/orders", { cache: "no-store" });
        if (response.status === 401 || response.status === 403) {
          setSessionExpired(true);
          stopped = true;
          return;
        }
        if (response.ok && !stopped) setOrders((await response.json()) as KitchenOrderView[]);
      } catch {
        // Offline for a moment: keep the last list and try again.
      } finally {
        inFlight = false;
        if (!stopped) timer = setTimeout(poll, POLL_MS);
      }
    }

    refreshRef.current = () => void poll();
    timer = setTimeout(poll, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const showNotice = useCallback((orderId: number, notice: Notice) => {
    setNotices((current) => new Map(current).set(orderId, notice));
    setTimeout(() => {
      setNotices((current) => {
        const next = new Map(current);
        next.delete(orderId);
        return next;
      });
    }, NOTICE_MS);
  }, []);

  async function advance(order: KitchenOrderView) {
    if (sendingRef.current.has(order.id)) return; // double tap before re-render
    sendingRef.current.add(order.id);
    setPending((current) => new Set(current).add(order.id));
    try {
      const result = await advanceOrderAction({
        orderId: order.id,
        expectedStatus: order.status,
      });
      if (result.outcome === "unauthorized") {
        setSessionExpired(true);
      } else if (result.outcome === "conflict") {
        // AC8.6: someone was faster; say what the status is now.
        showNotice(order.id, {
          orderNumber: order.order_number,
          text: `تغيّرت حالة هذا الطلب قبل قليل. الحالة الآن: ${result.statusLabel}`,
        });
      } else if (result.outcome !== "changed") {
        showNotice(order.id, { orderNumber: order.order_number, text: ERROR_TEXT });
      }
    } catch {
      showNotice(order.id, { orderNumber: order.order_number, text: ERROR_TEXT });
    } finally {
      sendingRef.current.delete(order.id);
      setPending((current) => {
        const next = new Set(current);
        next.delete(order.id);
        return next;
      });
      refreshRef.current(); // show the new state at once
    }
  }

  if (sessionExpired) {
    return (
      <p role="alert" className="text-lg text-red-700">
        انتهت الجلسة. سجّل الدخول من جديد.{" "}
        <Link href="/login" className="underline">
          دخول
        </Link>
      </p>
    );
  }

  // Notices for orders that left the list (for example, delivered by
  // someone else) are shown above the board with the order number.
  const shownIds = new Set(orders.map((order) => order.id));
  const orphanNotices = [...notices].filter(([id]) => !shownIds.has(id));

  return (
    <div className="flex flex-col gap-4">
      {orphanNotices.map(([id, notice]) => (
        <p key={id} role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">
          طلب رقم {notice.orderNumber}: {notice.text}
        </p>
      ))}

      {orders.length === 0 ? (
        <p className="text-lg text-zinc-600">لا توجد طلبات حالياً</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const label = KITCHEN_NEXT_ACTION_LABELS[order.status];
            const notice = notices.get(order.id);
            return (
              <li
                key={order.id}
                className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-2xl font-bold">#{order.order_number}</p>
                    <p className="text-lg">{order.customer_first_name}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-sm">
                    <span className="tabular-nums">{formatOrderTime(order.created_at)}</span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5">
                      {ORDER_TYPE_LABELS[order.order_type]}
                    </span>
                    {order.is_large_order && (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 font-bold text-white">
                        {LARGE_ORDER_BADGE}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="flex flex-col gap-1 border-y border-zinc-100 py-2">
                  {order.items.map((item, index) => (
                    <li key={index}>
                      <span className="font-bold tabular-nums">{item.quantity}×</span>{" "}
                      {item.item_name}
                      {item.note && (
                        <span className="block text-sm text-amber-800">{item.note}</span>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
                    {order.status_label}
                  </span>
                  <span className="text-lg font-bold">{formatPrice(order.total_agorot)}</span>
                </div>

                {notice && (
                  <p role="alert" className="text-sm text-amber-900">
                    {notice.text}
                  </p>
                )}

                {label && (
                  <button
                    type="button"
                    onClick={() => void advance(order)}
                    disabled={pending.has(order.id)}
                    className="rounded-xl bg-emerald-700 px-4 py-4 text-lg font-bold text-white active:bg-emerald-800 disabled:opacity-60"
                  >
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
