import { describe, expect, it } from "vitest";

import { MAX_ITEM_QUANTITY, TEXT_LIMITS } from "./limits";
import {
  constraintBody,
  maxLength,
  readMigration,
  readTablesMigration,
} from "@/tests/helpers/migration-sql";

const sql = readTablesMigration();

describe("limits match the tables migration", () => {
  it.each([
    ["categories_name_length", TEXT_LIMITS.categoryName],
    ["menu_items_name_length", TEXT_LIMITS.itemName],
    ["menu_items_description_length", TEXT_LIMITS.itemDescription],
    ["orders_customer_first_name_length", TEXT_LIMITS.customerFirstName],
    ["orders_customer_family_name_length", TEXT_LIMITS.customerFamilyName],
    ["orders_customer_phone_length", TEXT_LIMITS.customerPhone],
    ["order_items_note_length", TEXT_LIMITS.itemNote],
  ])("%s is %i", (name, limit) => {
    expect(maxLength(constraintBody(sql, name))).toBe(limit);
  });

  it("quantity per line is 1 to MAX_ITEM_QUANTITY", () => {
    expect(constraintBody(sql, "order_items_quantity_range")).toMatch(
      new RegExp(`quantity\\s+between\\s+1\\s+and\\s+${MAX_ITEM_QUANTITY}\\b`),
    );
  });

  it("record_order uses MAX_ITEM_QUANTITY as the combined limit", () => {
    const fn = readMigration("20261226000003_record_order.sql");
    const match = /c_max_quantity\s+constant\s+integer\s*:=\s*(\d+)/.exec(fn);
    expect(Number(match?.[1])).toBe(MAX_ITEM_QUANTITY);
  });
});
