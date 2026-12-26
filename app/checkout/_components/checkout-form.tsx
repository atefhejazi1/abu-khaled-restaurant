"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { MAX_QUANTITY_MESSAGE } from "@/app/_components/add-to-cart-button";
import { setCartLines, useCartLines } from "@/app/_components/cart-store";
import { Button, Card, Field, Notice } from "@/app/_components/ui";
import { orderTotal } from "@/lib/domain/cart";
import type { CartItemLine } from "@/lib/domain/cart-lines";
import { ORDER_TYPE_LABELS } from "@/lib/domain/labels";
import { TEXT_LIMITS } from "@/lib/domain/limits";
import { formatPrice } from "@/lib/domain/money";
import type { OrderType } from "@/lib/domain/order";
import { missingFields, type CustomerField } from "@/lib/domain/order-input";

import { submitOrderAction } from "../actions";

type Problem =
  | { kind: "unavailable"; menuItemIds: number[] }
  | { kind: "price"; changes: { menuItemId: number; priceAgorot: number }[] }
  | { kind: "limit" }
  | { kind: "network" }
  | { kind: "error" };

type Field = CustomerField | "orderType";

const REQUIRED = "هذا الحقل مطلوب";

export function CheckoutForm() {
  const router = useRouter();
  const lines = useCartLines();
  const [firstName, setFirstName] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderType, setOrderType] = useState<OrderType | null>(null);
  const [missing, setMissing] = useState<Field[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);

  // One key per order attempt, reused on every retry (AC4.2, AC4.3). It is
  // replaced only after the order is confirmed. Kept across a reload in T3.8.
  const keyRef = useRef<string | null>(null);
  const sendingRef = useRef(false);

  if (lines.length === 0 && !pending) {
    return (
      <Card className="flex flex-col gap-4">
        <p className="text-muted">السلة فارغة</p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-bold text-ember underline"
        >
          العودة إلى القائمة
        </Link>
      </Card>
    );
  }

  async function send(cart: CartItemLine[]) {
    if (sendingRef.current) return; // a second tap while sending (AC4.3)

    const empty: Field[] = missingFields({ firstName, familyName, phone });
    if (!orderType) empty.push("orderType");
    setMissing(empty);
    if (empty.length > 0 || !orderType) return; // AC2.6: nothing is sent

    keyRef.current ??= crypto.randomUUID();
    sendingRef.current = true;
    setPending(true);
    setProblem(null);

    try {
      const result = await submitOrderAction({
        idempotencyKey: keyRef.current,
        firstName,
        familyName,
        phone,
        orderType,
        lines: cart.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          note: line.note,
          seenPriceAgorot: line.priceAgorot,
        })),
      });

      switch (result.outcome) {
        case "created":
        case "existing":
          keyRef.current = null;
          setCartLines([]);
          router.replace(`/track/${result.trackingToken}`);
          return; // keep the button disabled while leaving
        case "missing_fields":
          setMissing(result.fields);
          break;
        case "item_unavailable":
          setProblem({ kind: "unavailable", menuItemIds: result.menuItemIds });
          break;
        case "price_changed":
          setProblem({ kind: "price", changes: result.items });
          break;
        case "quantity_exceeded":
          setProblem({ kind: "limit" });
          break;
        default:
          setProblem({ kind: "error" });
      }
    } catch {
      // AC4.1: the request did not arrive or the answer was lost. The cart
      // and the key stay as they are, so a retry cannot record twice.
      setProblem({ kind: "network" });
    }
    sendingRef.current = false;
    setPending(false);
  }

  function confirmNewPrices(changes: { menuItemId: number; priceAgorot: number }[]) {
    const prices = new Map(changes.map((c) => [c.menuItemId, c.priceAgorot]));
    const updated = lines.map((line) =>
      prices.has(line.menuItemId)
        ? { ...line, priceAgorot: prices.get(line.menuItemId)! }
        : line,
    );
    setCartLines(updated);
    void send(updated); // one tap: same key, new prices (AC2.4)
  }

  function removeUnavailable(ids: number[]) {
    setCartLines(lines.filter((line) => !ids.includes(line.menuItemId)));
    setProblem(null);
  }

  const nameOf = (id: number) => lines.find((l) => l.menuItemId === id)?.name ?? "";
  const priceOf = (id: number) => lines.find((l) => l.menuItemId === id)?.priceAgorot ?? 0;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void send(lines);
      }}
      className="flex flex-col gap-4"
    >
      <Card className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y divide-line">
          {lines.map((line) => (
            <li key={line.lineId} className="flex justify-between gap-3 py-2 first:pt-0">
              <span>
                <span className="font-bold">{line.name}</span> × {line.quantity}
                {line.note && <span className="block text-sm text-muted">{line.note}</span>}
              </span>
              <span className="font-bold">{formatPrice(line.priceAgorot * line.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-line pt-3 text-xl font-bold">
          <span>المجموع</span>
          <span>{formatPrice(orderTotal(lines))}</span>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <TextField
          id="firstName"
          label="الاسم الأول"
          value={firstName}
          onChange={setFirstName}
          maxLength={TEXT_LIMITS.customerFirstName}
          autoComplete="given-name"
          missing={missing.includes("firstName")}
        />
        <TextField
          id="familyName"
          label="اسم العائلة"
          value={familyName}
          onChange={setFamilyName}
          maxLength={TEXT_LIMITS.customerFamilyName}
          autoComplete="family-name"
          missing={missing.includes("familyName")}
        />
        <TextField
          id="phone"
          label="رقم الهاتف"
          value={phone}
          onChange={setPhone}
          maxLength={TEXT_LIMITS.customerPhone}
          autoComplete="tel"
          type="tel"
          missing={missing.includes("phone")}
        />
      </Card>

      <Card as="section">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">نوع الطلب</legend>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(ORDER_TYPE_LABELS) as OrderType[]).map((type) => (
              <label
                key={type}
                className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl border-2 px-4 text-lg font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember ${
                  orderType === type
                    ? "border-ember bg-ember-soft text-ember-dark"
                    : "border-field bg-surface text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="orderType"
                  value={type}
                  checked={orderType === type}
                  onChange={() => setOrderType(type)}
                  className="sr-only"
                />
                {ORDER_TYPE_LABELS[type]}
              </label>
            ))}
          </div>
          {missing.includes("orderType") && (
            <p className="text-sm text-danger-dark">{REQUIRED}</p>
          )}
        </fieldset>
      </Card>

      {problem?.kind === "unavailable" && (
        <Notice className="flex flex-col gap-3">
          <p>هذه الأصناف لم تعد متوفرة: {problem.menuItemIds.map(nameOf).join("، ")}</p>
          <Button
            variant="danger"
            onClick={() => removeUnavailable(problem.menuItemIds)}
            className="self-start"
          >
            احذفها من السلة
          </Button>
        </Notice>
      )}

      {problem?.kind === "price" && (
        <Notice tone="accent" className="flex flex-col gap-3">
          <p className="font-bold">تغيّر سعر بعض الأصناف:</p>
          <ul>
            {problem.changes.map((change) => (
              <li key={change.menuItemId}>
                {nameOf(change.menuItemId)}: {formatPrice(priceOf(change.menuItemId))} ←{" "}
                {formatPrice(change.priceAgorot)}
              </li>
            ))}
          </ul>
          <Button
            disabled={pending}
            onClick={() => confirmNewPrices(problem.changes)}
            className="self-start"
          >
            أوافق وأرسل الطلب
          </Button>
        </Notice>
      )}

      {problem?.kind === "limit" && <Notice>{MAX_QUANTITY_MESSAGE}</Notice>}
      {problem?.kind === "network" && (
        <Notice>لم يصل الطلب. تحقّق من الاتصال وحاول مرة أخرى.</Notice>
      )}
      {problem?.kind === "error" && <Notice>حدث خطأ. حاول مرة أخرى.</Notice>}

      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "جارٍ الإرسال…" : "أرسل الطلب"}
      </Button>
    </form>
  );
}

function TextField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  autoComplete: string;
  missing: boolean;
  type?: "text" | "tel";
}) {
  const tel = props.type === "tel";
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="font-bold">
        {props.label}
      </label>
      <Field
        id={props.id}
        type={props.type ?? "text"}
        inputMode={tel ? "tel" : undefined}
        dir={tel ? "ltr" : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        maxLength={props.maxLength}
        autoComplete={props.autoComplete}
        aria-invalid={props.missing}
        aria-describedby={props.missing ? `${props.id}-error` : undefined}
        invalid={props.missing}
        className={tel ? "text-end" : ""}
      />
      {props.missing && (
        <p id={`${props.id}-error`} className="text-sm text-danger-dark">
          {REQUIRED}
        </p>
      )}
    </div>
  );
}
