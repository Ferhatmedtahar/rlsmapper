import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S03",
  title: "Null hole: policy lets anonymous callers in",
  name: "null-hole",
  headline: ["policy lets signed-out callers in", "policies let signed-out callers in"],
  fix: "Remove the auth.uid() IS NULL branch and scope the policy TO authenticated.",
  severity: "high",
  summary: "A policy with auth.uid() IS NULL OR ... passes for every anonymous request.",
};
