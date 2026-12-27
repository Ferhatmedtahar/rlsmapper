import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S10",
  title: "Users may raise their own privileges",
  name: "self-privilege",
  headline: ["table lets users change their own role, plan or credits", "tables let users change their own role, plan or credits"],
  fix: "Grant update only on the columns users may change.",
  severity: "high",
  summary: "Users can update their own row, including a column such as role, plan or credits.",
};
