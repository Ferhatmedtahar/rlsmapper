/** From scanning 20 public Next.js and Supabase apps on Dec 28, 2026, with no configuration. Project names are left out on purpose. */
export const STATS = {
  date: "Dec 28, 2026",
  apps: 20,
  endpoints: 380,
  secretEndpoints: 36,
  appsWithHoles: 4,
  toFix: 10,
  real: 8,
  medianSeconds: 2.7,
  scores: [
    { label: "Great", count: 16 },
    { label: "Needs work", count: 3 },
    { label: "Critical", count: 1 },
  ],
  found: [
    { what: "Endpoints using the secret key with no user check", count: 6, real: 5 },
    { what: "Tables with RLS turned off", count: 3, real: 3 },
    { what: "Views that skip RLS", count: 1, real: 0 },
  ],
};
