import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C07",
  title: "Security definer function called with no user check",
  severity: "high",
  summary: "The endpoint calls an RLS-bypassing database function before checking who is calling.",
};
