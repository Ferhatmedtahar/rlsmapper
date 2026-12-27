import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S02",
  title: "Write policy that lets anyone in",
  name: "open-write-policy",
  headline: ["write policy lets anyone in", "write policies let anyone in"],
  fix: "Limit the policy to the row's owner instead of using (true).",
  severity: "high",
  summary: "An INSERT, UPDATE, DELETE or ALL policy whose condition is just true.",
};
