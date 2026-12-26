/**
 * Reads the local Supabase URL and keys. The second name in each pair is what
 * `supabase status -o env` prints, so `eval "$(supabase status -o env)"` is enough.
 */
const first = (...names: string[]) => names.map((n) => process.env[n]).find((v) => v);

export function localSupabaseEnv(): { apiUrl: string; publishable?: string; secret?: string } {
  return {
    apiUrl: first("RLSMAPPER_SUPABASE_URL", "API_URL") ?? "http://127.0.0.1:54321",
    publishable: first("RLSMAPPER_PUBLISHABLE_KEY", "PUBLISHABLE_KEY", "ANON_KEY"),
    secret: first("RLSMAPPER_SECRET_KEY", "SECRET_KEY", "SERVICE_ROLE_KEY"),
  };
}
