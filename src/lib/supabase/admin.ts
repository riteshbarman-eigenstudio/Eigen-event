// Server only. This client skips row-level security: use it for booking and nothing else.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

export function createAdminClient() {
  // No NEXT_PUBLIC_ prefix, so Next never sends this to the browser.
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return null;
  return { db: createClient<Database>(supabaseEnv().url, secret, { auth: { persistSession: false, autoRefreshToken: false } }), secret };
}
