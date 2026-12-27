import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S05",
  title: "Policy with no role",
  name: "policy-no-role",
  headline: ["policy also applies to signed-out callers", "policies also apply to signed-out callers"],
  fix: "Add TO authenticated to the policy.",
  severity: "medium",
  summary: "A policy without TO applies to every role, including anonymous callers.",
};
