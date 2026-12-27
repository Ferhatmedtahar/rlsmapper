import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C07",
  title: "Security definer function called with no user check",
  name: "definer-rpc-no-check",
  headline: ["call to a database function skips RLS with no user check", "calls to database functions skip RLS with no user check"],
  fix: "Check the user before the call, or check auth.uid() inside the function.",
  severity: "high",
  summary: "The endpoint calls an RLS-bypassing database function before checking who is calling.",
};
