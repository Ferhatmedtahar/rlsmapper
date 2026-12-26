import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S01",
  title: "Table with RLS off in an exposed schema",
  severity: "critical",
  summary: "Anyone with the publishable key can read or change every row through the Data API.",
};
