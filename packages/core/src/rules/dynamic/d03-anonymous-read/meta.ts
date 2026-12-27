import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D03",
  title: "Anonymous callers can read the table",
  name: "anonymous-read",
  headline: ["table can be read without signing in", "tables can be read without signing in"],
  fix: "Scope the SELECT policy TO authenticated, or list the table in publicTables.",
  severity: "high",
  summary: "With only the publishable key and no user, the Data API returned rows.",
};
