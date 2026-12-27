import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S08",
  title: "View that skips RLS",
  name: "view-skips-rls",
  headline: ["view ignores RLS", "views ignore RLS"],
  fix: "Set security_invoker = true on the view.",
  severity: "high",
  summary: "A view runs as its owner unless security_invoker is on, so it ignores the RLS of the tables it reads.",
};
