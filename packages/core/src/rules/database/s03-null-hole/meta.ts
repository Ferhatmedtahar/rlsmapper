import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S03",
  title: "Null hole: policy lets anonymous callers in",
  severity: "high",
  summary: "A policy with auth.uid() IS NULL OR ... passes for every anonymous request.",
};
