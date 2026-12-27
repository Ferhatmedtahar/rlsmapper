import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C03",
  title: "Query not filtered by the owner",
  name: "no-owner-filter",
  headline: ["query checks the user but isn't limited to that user's rows", "queries check the user but aren't limited to that user's rows"],
  fix: "Add .eq(\"user_id\", user.id) to the query, or set the owner column from user.id on insert.",
  severity: "high",
  summary: "The user is checked, but the secret-key query isn't limited to that user's rows.",
};
