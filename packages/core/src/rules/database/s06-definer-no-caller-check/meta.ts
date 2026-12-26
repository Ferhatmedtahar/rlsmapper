import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S06",
  title: "Security definer function anyone can call",
  severity: "high",
  summary: "A function that runs with its owner's rights, callable with rpc(), that never checks who is calling.",
};
