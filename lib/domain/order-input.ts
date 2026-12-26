// T3.6 Order input as sent by the checkout page. Validated on the server.
// Names and phone: required and within the length limits, no format rules.

import { z } from "zod";

import { MAX_ITEM_QUANTITY, MAX_ORDER_LINES, TEXT_LIMITS } from "./limits";
import { ORDER_TYPES } from "./order";

/** Trimmed; may be empty here so missingFields can report it (AC2.6). */
const customerText = (max: number) => z.string().trim().max(max);

export const orderLineSchema = z.object({
  menuItemId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
  note: z
    .string()
    .trim()
    .max(TEXT_LIMITS.itemNote)
    .nullable()
    .transform((note) => (note === "" ? null : note)),
  seenPriceAgorot: z.number().int().positive(),
});

export const orderInputSchema = z.object({
  idempotencyKey: z.uuid(),
  firstName: customerText(TEXT_LIMITS.customerFirstName),
  familyName: customerText(TEXT_LIMITS.customerFamilyName),
  phone: customerText(TEXT_LIMITS.customerPhone),
  orderType: z.enum(ORDER_TYPES),
  lines: z.array(orderLineSchema).min(1).max(MAX_ORDER_LINES),
});

export type OrderInput = z.infer<typeof orderInputSchema>;

export const CUSTOMER_FIELDS = ["firstName", "familyName", "phone"] as const;
export type CustomerField = (typeof CUSTOMER_FIELDS)[number];

/** The required customer fields that are empty after trimming (AC2.6). */
export function missingFields(
  input: Pick<OrderInput, CustomerField>,
): CustomerField[] {
  return CUSTOMER_FIELDS.filter((field) => input[field].trim() === "");
}
