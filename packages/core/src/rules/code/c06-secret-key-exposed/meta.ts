import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C06",
  title: "Secret key can reach the browser",
  severity: "critical",
  summary: "The secret key is in a NEXT_PUBLIC_ variable, hard-coded, or used in a client component.",
};
