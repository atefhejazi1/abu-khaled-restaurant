import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  claims: null as null | { sub: string; app_metadata?: unknown },
  user: null as null | Record<string, unknown>,
  adminCalls: [] as string[],
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/supabase/session", () => ({
  getSessionAuth: async () => ({
    getClaims: async () =>
      state.claims
        ? { data: { claims: state.claims }, error: null }
        : { data: null, error: { message: "no session" } },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  getAdminClient: () => ({
    auth: {
      admin: {
        getUserById: async (id: string) => {
          state.adminCalls.push(id);
          return state.user
            ? { data: { user: state.user }, error: null }
            : { data: { user: null }, error: { message: "not found" } };
        },
      },
    },
  }),
}));

const { requireStaff, requireStaffPage } = await import("./staff");

const ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

beforeEach(() => {
  state.claims = null;
  state.user = null;
  state.adminCalls = [];
});

describe("requireStaffPage", () => {
  it("AC12.1: no session goes to /login without reading the account", async () => {
    await expect(requireStaffPage(["kitchen"])).rejects.toThrow("REDIRECT /login");
    expect(state.adminCalls).toEqual([]);
  });

  it("AC12.3: a kitchen account on a manager page gets no access", async () => {
    state.claims = { sub: ID };
    state.user = { id: ID, app_metadata: { role: "kitchen" } };
    expect(await requireStaffPage(["manager"])).toBeNull();
  });

  it("AC12.5: a banned account with a valid token goes to /login", async () => {
    state.claims = { sub: ID, app_metadata: { role: "kitchen" } };
    state.user = { id: ID, app_metadata: { role: "kitchen" }, banned_until: "2126-01-01T00:00:00Z" };
    await expect(requireStaffPage(["kitchen"])).rejects.toThrow("REDIRECT /login");
    expect(state.adminCalls).toEqual([ID]);
  });

  it("reads the role from the fresh account, not from the token", async () => {
    state.claims = { sub: ID, app_metadata: { role: "manager" } };
    state.user = { id: ID, app_metadata: { role: "kitchen" } };
    expect(await requireStaffPage(["kitchen"])).toEqual({ id: ID, role: "kitchen" });
    expect(await requireStaffPage(["manager"])).toBeNull();
  });

  it("a deleted account goes to /login", async () => {
    state.claims = { sub: ID };
    await expect(requireStaffPage(["kitchen"])).rejects.toThrow("REDIRECT /login");
  });
});

describe("requireStaff (actions and routes)", () => {
  it("401 without a session, 403 for the wrong role, ok for the right one", async () => {
    expect(await requireStaff(["kitchen"])).toEqual({ ok: false, status: 401 });

    state.claims = { sub: ID };
    state.user = { id: ID, app_metadata: { role: "kitchen" } };
    expect(await requireStaff(["manager"])).toEqual({ ok: false, status: 403 });
    expect(await requireStaff(["kitchen"])).toEqual({
      ok: true,
      staff: { id: ID, role: "kitchen" },
    });
  });

  it("401 for a banned account", async () => {
    state.claims = { sub: ID };
    state.user = { id: ID, app_metadata: { role: "kitchen" }, banned_until: "2126-01-01T00:00:00Z" };
    expect(await requireStaff(["kitchen"])).toEqual({ ok: false, status: 401 });
  });
});
