import { describe, expect, it } from "vitest";

describe("test setup", () => {
  it("allows importing a module that starts with server-only", async () => {
    await expect(import("server-only")).resolves.toBeDefined();
  });

  it("resolves the @/ alias", async () => {
    const stub = await import("@/tests/stubs/server-only");
    expect(stub).toBeDefined();
  });
});
