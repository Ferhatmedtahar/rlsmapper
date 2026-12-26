import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C03",
  title: "Query not filtered by the owner",
  severity: "high",
  summary: "The user is checked, but the secret-key query isn't limited to that user's rows.",
};
