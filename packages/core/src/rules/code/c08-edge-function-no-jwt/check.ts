import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  return privilegedCalls(
    ctx.map.endpoints,
    ({ endpoint, call }) =>
      endpoint.entry.kind === "edge-function" &&
      endpoint.entry.verifyJwt === false &&
      (call.guard === "none" || call.guard === "unchecked"),
  ).map(({ endpoint, call }) =>
    makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: "high",
      message: `Anyone can call edge function ${endpoint.entry.name}, and it uses the secret key on ${targetLabel(call)} without checking the caller.`,
      fix: "Turn verify_jwt back on, or verify the caller yourself (getUser with the Authorization header, or a webhook signature).",
      location: { file: call.file, line: call.line },
      endpoint: endpoint.label,
      symbol: endpoint.entry.name,
      object: `${call.schema}.${call.target ?? "?"}`,
    }),
  );
}
