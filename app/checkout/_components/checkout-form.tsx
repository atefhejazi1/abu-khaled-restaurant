"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { MAX_QUANTITY_MESSAGE } from "@/app/_components/add-to-cart-button";
import { setCartLines, useCartLines } from "@/app/_components/cart-store";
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
      <div className="flex flex-col gap-4">
        <p className="text-zinc-600">السلة فارغة</p>
        <Link href="/" className="text-emerald-700 underline">
          العودة إلى القائمة
        </Link>
      </div>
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
      className="flex flex-col gap-5"
    >
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200">
        {lines.map((line) => (
          <li key={line.lineId} className="flex justify-between gap-3 p-3 text-sm">
            <span>
              {line.name} × {line.quantity}
              {line.note && <span className="block text-zinc-600">{line.note}</span>}
            </span>
            <span>{formatPrice(line.priceAgorot * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between text-lg font-bold">
        <span>المجموع</span>
        <span>{formatPrice(orderTotal(lines))}</span>
      </div>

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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">نوع الطلب</legend>
        <div className="flex gap-3">
          {(Object.keys(ORDER_TYPE_LABELS) as OrderType[]).map((type) => (
            <label
              key={type}
              className={`flex-1 cursor-pointer rounded-xl border px-4 py-3 text-center font-medium ${
                orderType === type
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-zinc-300"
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
          <p className="text-sm text-red-700">{REQUIRED}</p>
        )}
      </fieldset>

      {problem?.kind === "unavailable" && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl bg-red-50 p-4 text-red-800">
          <p>
            هذه الأصناف لم تعد متوفرة: {problem.menuItemIds.map(nameOf).join("، ")}
          </p>
          <button
            type="button"
            onClick={() => removeUnavailable(problem.menuItemIds)}
            className="self-start rounded-lg bg-red-700 px-4 py-2 text-white"
          >
            احذفها من السلة
          </button>
        </div>
      )}

      {problem?.kind === "price" && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl bg-amber-50 p-4 text-amber-900">
          <p>تغيّر سعر بعض الأصناف:</p>
          <ul>
            {problem.changes.map((change) => (
              <li key={change.menuItemId}>
                {nameOf(change.menuItemId)}: {formatPrice(priceOf(change.menuItemId))} ←{" "}
                {formatPrice(change.priceAgorot)}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={pending}
            onClick={() => confirmNewPrices(problem.changes)}
            className="self-start rounded-lg bg-amber-700 px-4 py-2 text-white disabled:opacity-50"
          >
            أوافق وأرسل الطلب
          </button>
        </div>
      )}

      {problem?.kind === "limit" && (
        <p role="alert" className="text-red-700">{MAX_QUANTITY_MESSAGE}</p>
      )}
      {problem?.kind === "network" && (
        <p role="alert" className="text-red-700">
          لم يصل الطلب. تحقّق من الاتصال وحاول مرة أخرى.
        </p>
      )}
      {problem?.kind === "error" && (
        <p role="alert" className="text-red-700">حدث خطأ. حاول مرة أخرى.</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white active:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "جارٍ الإرسال…" : "أرسل الطلب"}
      </button>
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
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        type={props.type ?? "text"}
        inputMode={props.type === "tel" ? "tel" : undefined}
        dir={props.type === "tel" ? "ltr" : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        maxLength={props.maxLength}
        autoComplete={props.autoComplete}
        aria-invalid={props.missing}
        aria-describedby={props.missing ? `${props.id}-error` : undefined}
        className={`rounded-lg border px-3 py-2 ${
          props.missing ? "border-red-600" : "border-zinc-300"
        } ${props.type === "tel" ? "text-end" : ""}`}
      />
      {props.missing && (
        <p id={`${props.id}-error`} className="text-sm text-red-700">
          {REQUIRED}
        </p>
      )}
    </div>
  );
}
