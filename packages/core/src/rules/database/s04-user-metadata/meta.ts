import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S04",
  title: "Policy trusts user metadata",
  name: "trusts-user-metadata",
  headline: ["policy trusts metadata users can edit", "policies trust metadata users can edit"],
  fix: "Use app_metadata or a roles table instead of user_metadata.",
  severity: "high",
  summary: "user_metadata is editable by the user, so a policy must never rely on it.",
};
