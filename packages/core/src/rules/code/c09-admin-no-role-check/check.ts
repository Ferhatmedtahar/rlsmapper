import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";
import { checksRole, isAdminPath } from "./role-check.js";

export function check(ctx: CodeContext): Finding[] {
  const { roles, paths, roleGuards } = ctx.admin;
  const reported = new Set<string>();
  return privilegedCalls(ctx.map.endpoints, ({ endpoint, call }) => call.guard === "verified" && isAdminPath(endpoint.entry.file, paths))
    .filter(({ endpoint }) => {
      if (reported.has(endpoint.label)) return false;
      reported.add(endpoint.label);
      return !checksRole(endpoint.entry.fn, roles, roleGuards);
    })
    .map(({ endpoint, call }) =>
      makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "medium",
        message: `Checks that a user is signed in, then uses the secret key on ${targetLabel(call)} without checking for the ${roles.join(" or ")} role, so any signed-in user can call it.`,
        fix: meta.fix,
        location: { file: call.file, line: call.line },
        endpoint: endpoint.label,
        symbol: endpoint.entry.name,
        object: `${call.schema}.${call.target ?? "?"}`,
      }),
    );
}
