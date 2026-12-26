import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: DatabaseContext): Finding[] {
  const { snapshot, publicTables } = ctx;
  return snapshot.policies
    .filter((p) => snapshot.exposedSchemas.includes(p.schema))
    .filter((p) => p.roles.length === 1 && p.roles[0] === "public")
    .filter((p) => !(p.command === "SELECT" && publicTables.has(`${p.schema}.${p.table}`)))
    .map((p) =>
      makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `Policy "${p.name}" on ${p.schema}.${p.table} has no TO clause, so it also applies to anonymous callers.`,
        fix: "Add TO authenticated, or TO anon if anonymous access is intended.",
        location: { file: ctx.sourceLabel },
        object: `${p.schema}.${p.table}`,
        symbol: p.name,
      }),
    );
}
