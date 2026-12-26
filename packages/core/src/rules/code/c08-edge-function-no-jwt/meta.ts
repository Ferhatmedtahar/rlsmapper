import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C08",
  title: "Open edge function uses the secret key",
  severity: "high",
  summary: "verify_jwt is off for this edge function, it uses the secret key, and it has no check of its own.",
};
