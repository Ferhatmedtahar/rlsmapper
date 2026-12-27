import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C05",
  title: "getSession() used as the server-side check",
  name: "get-session-check",
  headline: ["endpoint trusts getSession() on the server", "endpoints trust getSession() on the server"],
  fix: "Use supabase.auth.getUser() or getClaims() instead; getSession() doesn't verify the cookie.",
  severity: "medium",
  summary: "getSession() reads the cookie without verifying it; use getUser() or getClaims() on the server.",
};
