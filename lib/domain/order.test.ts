import { describe, expect, it } from "vitest";

import { CANCEL_REASONS, ORDER_STATUSES, ORDER_TYPES } from "./order";
import {
  constraintBody,
  quotedValues,
  readTablesMigration,
} from "@/tests/helpers/migration-sql";

const sql = readTablesMigration();

describe("order codes match the tables migration", () => {
  it("statuses on orders", () => {
    expect(quotedValues(constraintBody(sql, "orders_status_check"))).toEqual([
      ...ORDER_STATUSES,
    ]);
  });

  it("statuses on order_status_history", () => {
    expect(
      quotedValues(constraintBody(sql, "order_status_history_status_check")),
    ).toEqual([...ORDER_STATUSES]);
  });

  it("cancel reasons", () => {
    expect(
      quotedValues(constraintBody(sql, "orders_cancel_reason_check")),
    ).toEqual([...CANCEL_REASONS]);
  });

  it("order types", () => {
    expect(quotedValues(constraintBody(sql, "orders_order_type_check"))).toEqual(
      [...ORDER_TYPES],
    );
  });
});
