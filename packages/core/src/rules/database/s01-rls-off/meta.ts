import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S01",
  title: "Table with RLS off in an exposed schema",
  name: "rls-off",
  headline: ["table has RLS turned off", "tables have RLS turned off"],
  fix: "Enable row level security on the table and add policies.",
  severity: "critical",
  summary: "Anyone with the publishable key can read or change every row through the Data API.",
};
