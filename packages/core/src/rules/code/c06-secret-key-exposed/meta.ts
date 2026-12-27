import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C06",
  title: "Secret key can reach the browser",
  name: "secret-key-exposed",
  headline: ["place lets the secret key reach the browser", "places let the secret key reach the browser"],
  fix: "Keep the secret key in a server-only variable without NEXT_PUBLIC_, and rotate it if it was exposed.",
  severity: "critical",
  summary: "The secret key is in a NEXT_PUBLIC_ variable, hard-coded, or used in a client component.",
};
