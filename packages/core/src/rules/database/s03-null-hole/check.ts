import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

const NULL_UID = /auth\.uid\(\)(?:\s+as\s+\w+)?\s*\)*\s*is\s+null/i;

export function check(ctx: DatabaseContext): Finding[] {
  return ctx.snapshot.policies
    .filter((p) => NULL_UID.test(p.using ?? "") || NULL_UID.test(p.withCheck ?? ""))
    .map((p) =>
      makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `Policy "${p.name}" on ${p.schema}.${p.table} passes when auth.uid() is null, which is true for every anonymous request.`,
        fix: "Remove the auth.uid() IS NULL branch and scope the policy TO authenticated.",
        location: { file: ctx.sourceLabel },
        object: `${p.schema}.${p.table}`,
        symbol: p.name,
      }),
    );
}
