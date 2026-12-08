/** Supabase connection settings. See .env.example. */
export function supabaseEnv() {
  // Written out in full so Next can inline them.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Copy .env.example to .env.local and fill it in.");
  return { url, key };
}
