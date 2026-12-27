import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C01",
  title: "Endpoint uses a client that bypasses RLS",
  name: "uses-secret-key",
  headline: ["endpoint uses the secret key", "endpoints use the secret key"],
  fix: "Nothing to fix. Each one must check the user before it queries.",
  severity: "info",
  summary: "An inventory entry, not a problem by itself: this endpoint uses the secret key.",
};
