import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { z } from "zod";

// Staff login and session only. The publishable key must never be used to
// read or write tables, so this module returns only the `auth` part of the
// client: callers cannot reach `.from()` through it.

const sessionEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

function readSessionEnv() {
  const result = sessionEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    const names = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ];
    throw new Error(
      `Missing or invalid environment variables: ${names.join(", ")}`,
    );
  }

  return result.data;
}

export type SessionAuth = SupabaseClient["auth"];

/**
 * Supabase Auth bound to the request cookies. Create one per request.
 * Refreshing the session in proxy.ts is part of T3.11.
 */
export async function getSessionAuth(): Promise<SessionAuth> {
  const env = readSessionEnv();
  const cookieStore = await cookies();

  const client = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot set cookies. Server Functions and
            // Route Handlers can; proxy.ts will refresh the session (T3.11).
          }
        },
      },
    },
  );

  return client.auth;
}
