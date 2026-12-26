import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

// The only file that may read SUPABASE_SECRET_KEY (see AGENTS.md).
// Never log, return, or expose the key.

const adminEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
});

let adminClient: SupabaseClient | undefined;

function readAdminEnv() {
  const result = adminEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });

  if (!result.success) {
    // Report variable names only, never their values.
    const names = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ];
    throw new Error(
      `Missing or invalid environment variables: ${names.join(", ")}`,
    );
  }

  return result.data;
}

/**
 * Server-side Supabase client with the secret key. Bypasses RLS, so only
 * server modules may use it. Created on first use so that importing this
 * file does not require the key (build, tests).
 */
export function getAdminClient(): SupabaseClient {
  if (!adminClient) {
    const env = readAdminEnv();
    adminClient = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SECRET_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      },
    );
  }
  return adminClient;
}
