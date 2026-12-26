import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  return privilegedCalls(ctx.map.endpoints, ({ call }) => call.guard === "session-only").map(({ endpoint, call }) =>
    makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: "high",
      message: `Only getSession() is checked before the secret key is used on ${targetLabel(call)}. The session cookie isn't verified.`,
      fix: "Use supabase.auth.getUser() or supabase.auth.getClaims() instead of getSession().",
      location: { file: call.file, line: call.line },
      endpoint: endpoint.label,
      symbol: endpoint.entry.name,
      object: `${call.schema}.${call.target ?? "?"}`,
    }),
  );
}
