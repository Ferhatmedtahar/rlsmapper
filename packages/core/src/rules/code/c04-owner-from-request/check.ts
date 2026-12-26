import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  return privilegedCalls(ctx.map.endpoints, ({ call }) => call.kind === "table" && call.ownerValue === "request").map(
    ({ endpoint, call }) => {
      const column = ctx.ownerColumns.get(`${call.schema}.${call.target}`) ?? "owner column";
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `The ${column} value for ${targetLabel(call)} comes from the request, so a caller can pass someone else's id.`,
        fix: `Take ${column} from the signed-in user (user.id), never from params, the body or form data.`,
        location: { file: call.file, line: call.line },
        endpoint: endpoint.label,
        symbol: endpoint.entry.name,
        object: `${call.schema}.${call.target}`,
      });
    },
  );
}
