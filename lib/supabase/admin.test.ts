import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Made-up values. Tests never read .env files or contact Supabase.
const FAKE_URL = "https://example.supabase.co";
const FAKE_SECRET = "sb_secret_fake-value-for-tests-only";

describe("getAdminClient", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws and names the variable when the secret key is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", FAKE_URL);
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const { getAdminClient } = await import("./admin");

    expect(() => getAdminClient()).toThrow(/SUPABASE_SECRET_KEY/);
  });

  it("throws and names the variable when the URL is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", FAKE_SECRET);
    const { getAdminClient } = await import("./admin");

    expect(() => getAdminClient()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("never puts the secret key in the error message", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not-a-url");
    vi.stubEnv("SUPABASE_SECRET_KEY", FAKE_SECRET);
    const { getAdminClient } = await import("./admin");

    let message = "";
    try {
      getAdminClient();
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toMatch(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(message).not.toContain(FAKE_SECRET);
  });

  it("creates a client when both variables are set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", FAKE_URL);
    vi.stubEnv("SUPABASE_SECRET_KEY", FAKE_SECRET);
    const { getAdminClient } = await import("./admin");

    const client = getAdminClient();
    expect(typeof client.from).toBe("function");
    expect(getAdminClient()).toBe(client);
  });
});
