import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C08",
  title: "Open edge function uses the secret key",
  name: "open-edge-function",
  headline: ["edge function is open to anyone and uses the secret key", "edge functions are open to anyone and use the secret key"],
  fix: "Turn verify_jwt back on, or check the caller inside the function.",
  severity: "high",
  summary: "verify_jwt is off for this edge function, it uses the secret key, and it has no check of its own.",
};
