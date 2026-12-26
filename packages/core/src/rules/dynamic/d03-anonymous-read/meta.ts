import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D03",
  title: "Anonymous callers can read the table",
  severity: "high",
  summary: "With only the publishable key and no user, the Data API returned rows.",
};
