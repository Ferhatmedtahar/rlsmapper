import type { DynamicRuleMeta } from "../context.js";

export const meta: DynamicRuleMeta = {
  id: "D01",
  title: "One user can read another user's rows",
  name: "cross-user-read",
  headline: ["table lets one user read another's rows", "tables let one user read another's rows"],
  fix: "Scope the SELECT policy to the row's owner.",
  severity: "critical",
  summary: "Signed in as user B, the Data API returned a row that belongs to user A.",
};
