import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C02",
  title: "Secret-key query with no user check",
  name: "no-user-check",
  headline: ["endpoint uses the secret key without checking who is calling", "endpoints use the secret key without checking who is calling"],
  fix: "Check the user with supabase.auth.getUser() and return 401 when there is none, before the query.",
  severity: "high",
  summary: "The endpoint reads or writes with the secret key before checking who is calling.",
};
