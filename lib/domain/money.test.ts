import { describe, expect, it } from "vitest";

import { formatPrice } from "./money";

describe("formatPrice", () => {
  it("whole shekels without decimals", () => {
    expect(formatPrice(4500)).toBe("45 ₪");
    expect(formatPrice(600)).toBe("6 ₪");
  });

  it("two decimals when there are agorot", () => {
    expect(formatPrice(1250)).toBe("12.50 ₪");
    expect(formatPrice(20001)).toBe("200.01 ₪");
  });

  it("zero", () => {
    expect(formatPrice(0)).toBe("0 ₪");
  });
});
