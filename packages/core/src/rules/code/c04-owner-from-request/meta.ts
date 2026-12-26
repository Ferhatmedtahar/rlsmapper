import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C04",
  title: "Owner id taken from the request",
  severity: "high",
  summary: "The owner or tenant id comes from the body, params or form data instead of the session.",
};
