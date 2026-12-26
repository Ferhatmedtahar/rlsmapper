import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S05",
  title: "Policy with no role",
  severity: "medium",
  summary: "A policy without TO applies to every role, including anonymous callers.",
};
