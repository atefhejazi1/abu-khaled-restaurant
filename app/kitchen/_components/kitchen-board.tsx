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
import type { OrderStatus } from "@/lib/domain/order";

import { Badge, Button, Card, Notice, type CardTone } from "@/app/_components/ui";

import { advanceOrderAction } from "../actions";

/** Card tint per status, so new, preparing, and ready differ at a glance. */
const TONES: Partial<Record<OrderStatus, CardTone>> = {
  new: "new",
  preparing: "preparing",
  ready: "ready",
};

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
      <Notice className="text-lg">
        انتهت الجلسة. سجّل الدخول من جديد.{" "}
        <Link href="/login" className="font-bold underline">
          دخول
        </Link>
      </Notice>
    );
  }

  // Notices for orders that left the list (for example, delivered by
  // someone else) are shown above the board with the order number.
  const shownIds = new Set(orders.map((order) => order.id));
  const orphanNotices = [...notices].filter(([id]) => !shownIds.has(id));

  return (
    <div className="flex flex-col gap-4">
      {orphanNotices.map(([id, notice]) => (
        <Notice key={id} tone="accent" className="text-lg">
          طلب رقم {notice.orderNumber}: {notice.text}
        </Notice>
      ))}

      {orders.length === 0 ? (
        <Card>
          <p className="text-xl text-muted">لا توجد طلبات حالياً</p>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const label = KITCHEN_NEXT_ACTION_LABELS[order.status];
            const notice = notices.get(order.id);
            return (
              <Card
                as="li"
                key={order.id}
                tone={TONES[order.status] ?? "plain"}
                className="flex flex-col gap-3"
              >
                {order.is_large_order && (
                  <Badge tone="ink" large className="self-start">
                    {LARGE_ORDER_BADGE}
                  </Badge>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-5xl font-bold tabular-nums leading-none">
                      #{order.order_number}
                    </p>
                    <p className="mt-2 text-2xl font-bold">{order.customer_first_name}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge large className="tabular-nums">
                      {formatOrderTime(order.created_at)}
                    </Badge>
                    <Badge large>{ORDER_TYPE_LABELS[order.order_type]}</Badge>
                  </div>
                </div>

                <ul className="flex flex-col gap-1.5 rounded-xl bg-surface p-3 text-lg">
                  {order.items.map((item, index) => (
                    <li key={index}>
                      <span className="font-bold tabular-nums">{item.quantity}×</span>{" "}
                      {item.item_name}
                      {item.note && (
                        <span className="block text-base font-bold text-ember-dark">
                          {item.note}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold">{order.status_label}</span>
                  <span className="text-2xl font-bold">{formatPrice(order.total_agorot)}</span>
                </div>

                {notice && (
                  <Notice tone="accent" className="text-base">
                    {notice.text}
                  </Notice>
                )}

                {label && (
                  <Button
                    size="xl"
                    block
                    variant={order.status === "new" ? "primary" : "success"}
                    onClick={() => void advance(order)}
                    disabled={pending.has(order.id)}
                  >
                    {label}
                  </Button>
                )}
              </Card>
            );
          })}
        </ul>
      )}
    </div>
  );
}
