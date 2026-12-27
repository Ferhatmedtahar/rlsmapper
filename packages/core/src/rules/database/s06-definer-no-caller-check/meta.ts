import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S06",
  title: "Security definer function anyone can call",
  name: "open-definer-function",
  headline: ["database function anyone can call skips RLS", "database functions anyone can call skip RLS"],
  fix: "Check auth.uid() inside the function, or revoke execute from anon and authenticated.",
  severity: "high",
  summary: "A function that runs with its owner's rights, callable with rpc(), that never checks who is calling.",
};
