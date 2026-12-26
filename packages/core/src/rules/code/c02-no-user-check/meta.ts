import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C02",
  title: "Secret-key query with no user check",
  severity: "high",
  summary: "The endpoint reads or writes with the secret key before checking who is calling.",
};
