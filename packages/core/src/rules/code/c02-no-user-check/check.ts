import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  return privilegedCalls(
    ctx.map.endpoints,
    ({ endpoint, call }) =>
      (call.guard === "none" || call.guard === "unchecked") && endpoint.entry.verifyJwt !== false,
  ).map(({ endpoint, call }) => {
    const edge = endpoint.entry.kind === "edge-function";
    const viaMiddleware = ctx.map.middlewareAuth && !edge;
    return makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: call.guard === "none" && !edge && !viaMiddleware ? "high" : "medium",
      message:
        call.guard === "unchecked"
          ? `Gets the user but never stops when there is none, then uses the secret key on ${targetLabel(call)}.`
          : `Uses the secret key on ${targetLabel(call)} without checking who is calling${viaMiddleware ? ", unless middleware.ts covers this route" : ""}.`,
      fix: "Call supabase.auth.getUser() on a normal client first and return 401 when there is no user.",
      location: { file: call.file, line: call.line },
      endpoint: endpoint.label,
      symbol: endpoint.entry.name,
      object: `${call.schema}.${call.target ?? "?"}`,
    });
  });
}
