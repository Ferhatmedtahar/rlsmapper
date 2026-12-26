import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S10",
  title: "Users may raise their own privileges",
  severity: "high",
  summary: "Users can update their own row, including a column such as role, plan or credits.",
};
