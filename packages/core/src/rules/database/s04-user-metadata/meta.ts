import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S04",
  title: "Policy trusts user metadata",
  severity: "high",
  summary: "user_metadata is editable by the user, so a policy must never rely on it.",
};
