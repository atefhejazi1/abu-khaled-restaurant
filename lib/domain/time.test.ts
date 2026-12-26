import { describe, expect, it } from "vitest";

import { formatOrderTime } from "./time";

describe("formatOrderTime (Asia/Gaza)", () => {
  it("winter time is UTC+2", () => {
    expect(formatOrderTime("2026-12-26T10:05:00Z")).toBe("12:05");
  });

  it("summer time is UTC+3", () => {
    expect(formatOrderTime("2026-07-01T10:05:00Z")).toBe("13:05");
  });

  it("crosses midnight correctly", () => {
    expect(formatOrderTime("2026-12-26T22:30:00Z")).toBe("00:30");
  });
});
