import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  const seen = new Set<string>();
  return ctx.map.endpoints.flatMap((endpoint) =>
    endpoint.calls
      .filter((c) => c.kind === "rpc" && !c.privileged && (c.guard === "none" || c.guard === "unchecked"))
      .filter((c) => c.target !== null && ctx.definerFunctions.has(`${c.schema}.${c.target}`))
      .filter((c) => !seen.has(`${endpoint.label}|${c.target}`) && seen.add(`${endpoint.label}|${c.target}`))
      .map((c) =>
        makeFinding({
          rule: meta.id,
          title: meta.title,
          severity: meta.severity,
          confidence: "medium",
          message: `Calls ${c.target}(), a security definer function that bypasses RLS, without checking who is calling.`,
          fix: "Check the user before the call, or check auth.uid() inside the function.",
          location: { file: c.file, line: c.line },
          endpoint: endpoint.label,
          symbol: endpoint.entry.name,
          object: `${c.schema}.${c.target}`,
        }),
      ),
  );
}
