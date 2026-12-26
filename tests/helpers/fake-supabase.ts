// Minimal stand-in for the Supabase client in module tests. Each call to
// from(table) returns a chain whose terminal call resolves to the next queued
// reply for that table. rpc(name, args) resolves to the queued reply for name.
// Every call is recorded so tests can assert what was (not) requested.

type Reply = { data: unknown; error: unknown };

export function createFakeSupabase() {
  const tableReplies = new Map<string, Reply[]>();
  const rpcReplies = new Map<string, Reply[]>();
  const calls: { kind: "from" | "rpc"; name: string; args?: unknown; steps: string[] }[] =
    [];

  const take = (map: Map<string, Reply[]>, name: string): Reply => {
    const queue = map.get(name);
    if (!queue || queue.length === 0) throw new Error(`no fake reply for ${name}`);
    return queue.shift()!;
  };

  const client = {
    from(table: string) {
      const call = { kind: "from" as const, name: table, steps: [] as string[] };
      calls.push(call);
      const chain: Record<string, unknown> = {};
      for (const step of ["select", "eq", "order", "limit", "in"]) {
        chain[step] = (...args: unknown[]) => {
          call.steps.push(`${step}(${JSON.stringify(args)})`);
          return chain;
        };
      }
      chain.maybeSingle = () => Promise.resolve(take(tableReplies, table));
      chain.single = chain.maybeSingle;
      chain.then = (resolve: (r: Reply) => unknown, reject: (e: unknown) => unknown) =>
        Promise.resolve(take(tableReplies, table)).then(resolve, reject);
      return chain;
    },
    rpc(name: string, args: unknown) {
      calls.push({ kind: "rpc", name, args, steps: [] });
      return Promise.resolve(take(rpcReplies, name));
    },
  };

  return {
    client,
    calls,
    replyFrom(table: string, reply: Reply) {
      tableReplies.set(table, [...(tableReplies.get(table) ?? []), reply]);
    },
    replyRpc(name: string, reply: Reply) {
      rpcReplies.set(name, [...(rpcReplies.get(name) ?? []), reply]);
    },
  };
}
