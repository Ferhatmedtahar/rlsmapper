import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C04",
  title: "Owner id taken from the request",
  name: "owner-from-request",
  headline: ["query takes the user id from the request", "queries take the user id from the request"],
  fix: "Use user.id from the signed-in user, never an id from params, the body or form data.",
  severity: "high",
  summary: "The owner or tenant id comes from the body, params or form data instead of the session.",
};
