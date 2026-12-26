import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: DatabaseContext): Finding[] {
  return ctx.snapshot.functions
    .filter((f) => f.securityDefiner && !f.searchPath?.trim())
    .map((f) => {
      const signature = `${f.schema}.${f.name}(${f.args})`;
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `${signature} is security definer but sets no search_path.`,
        fix: `alter function ${signature} set search_path = ''; and schema-qualify the names inside it.`,
        location: { file: ctx.sourceLabel },
        object: `${f.schema}.${f.name}`,
      });
    });
}
