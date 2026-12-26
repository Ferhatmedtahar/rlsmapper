import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D02",
  title: "One user can change or delete another user's rows",
  severity: "critical",
  summary: "Signed in as user B, an update or delete reached a row that belongs to user A.",
};
