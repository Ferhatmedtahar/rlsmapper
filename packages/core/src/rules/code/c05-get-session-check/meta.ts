import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C05",
  title: "getSession() used as the server-side check",
  severity: "medium",
  summary: "getSession() reads the cookie without verifying it; use getUser() or getClaims() on the server.",
};
