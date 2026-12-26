import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D01",
  title: "One user can read another user's rows",
  severity: "critical",
  summary: "Signed in as user B, the Data API returned a row that belongs to user A.",
};
