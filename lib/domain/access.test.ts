import { describe, expect, it } from "vitest";

import { decideAccess } from "./access";

const now = new Date("2026-12-26T12:00:00Z");
const kitchen = { app_metadata: { role: "kitchen" }, banned_until: null };
const manager = { app_metadata: { role: "manager" }, banned_until: null };

describe("decideAccess", () => {
  it("no account is anonymous (AC12.1)", () => {
    expect(decideAccess(null, ["kitchen"], now)).toEqual({ kind: "anonymous" });
  });

  it("AC12.5: an account banned until a future time is disabled", () => {
    const banned = { ...kitchen, banned_until: "2126-01-01T00:00:00Z" };
    expect(decideAccess(banned, ["kitchen"], now)).toEqual({ kind: "disabled" });
  });

  it("a ban that already ended does not block", () => {
    const expired = { ...kitchen, banned_until: "2026-01-01T00:00:00Z" };
    expect(decideAccess(expired, ["kitchen"], now)).toEqual({ kind: "ok", role: "kitchen" });
  });

  it("an unreadable ban date counts as disabled", () => {
    const odd = { ...kitchen, banned_until: "not a date" };
    expect(decideAccess(odd, ["kitchen"], now)).toEqual({ kind: "disabled" });
  });

  it("disabled wins over the role", () => {
    const banned = { ...manager, banned_until: "2126-01-01T00:00:00Z" };
    expect(decideAccess(banned, ["manager"], now).kind).toBe("disabled");
  });

  it("AC12.3: a kitchen account on a manager page is forbidden", () => {
    expect(decideAccess(kitchen, ["manager"], now)).toEqual({
      kind: "forbidden",
      role: "kitchen",
    });
  });

  it("the right role is allowed", () => {
    expect(decideAccess(manager, ["manager"], now)).toEqual({ kind: "ok", role: "manager" });
    expect(decideAccess(kitchen, ["kitchen", "manager"], now)).toEqual({
      kind: "ok",
      role: "kitchen",
    });
  });

  it("ignores a role in user_metadata (ADR-007)", () => {
    const sneaky = { app_metadata: {}, user_metadata: { role: "manager" }, banned_until: null };
    expect(decideAccess(sneaky, ["manager"], now)).toEqual({ kind: "no_role" });
  });

  it("an unknown role is no role", () => {
    const odd = { app_metadata: { role: "admin" }, banned_until: null };
    expect(decideAccess(odd, ["manager"], now)).toEqual({ kind: "no_role" });
  });
});
