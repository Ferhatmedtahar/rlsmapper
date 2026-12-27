import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D02",
  title: "One user can change or delete another user's rows",
  name: "cross-user-write",
  headline: ["table lets one user change another's rows", "tables let one user change another's rows"],
  fix: "Scope UPDATE and DELETE policies to the row's owner.",
  severity: "critical",
  summary: "Signed in as user B, an update or delete reached a row that belongs to user A.",
};
