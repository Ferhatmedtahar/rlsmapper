import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S02",
  title: "Write policy that lets anyone in",
  severity: "high",
  summary: "An INSERT, UPDATE, DELETE or ALL policy whose condition is just true.",
};
