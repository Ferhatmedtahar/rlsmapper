import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

export function check(ctx: CodeContext): Finding[] {
  return ctx.map.endpoints
    .filter((e) => e.calls.some((c) => c.privileged))
    .map((e) => {
      const targets = [...new Set(e.calls.filter((c) => c.privileged).map(targetLabel))];
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `Uses the secret key for ${targets.join(", ")}.`,
        fix: "Nothing to fix. Make sure the endpoint checks the user before every query.",
        location: { file: e.entry.file, line: e.line },
        endpoint: e.label,
        symbol: e.entry.name,
      });
    });
}
