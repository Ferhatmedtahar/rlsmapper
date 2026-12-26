import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { PolicyInfo } from "../../../schema/model.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

const CLIENT_ROLES = ["public", "anon", "authenticated"];

function isAlwaysTrue(expr: string | null): boolean {
  return expr !== null && /^\(*\s*true\s*\)*$/i.test(expr.trim());
}

function isOpenWrite(p: PolicyInfo): boolean {
  return (
    p.permissive &&
    p.command !== "SELECT" &&
    p.roles.some((r) => CLIENT_ROLES.includes(r)) &&
    (isAlwaysTrue(p.using) || isAlwaysTrue(p.withCheck))
  );
}

export function check(ctx: DatabaseContext): Finding[] {
  return ctx.snapshot.policies.filter(isOpenWrite).map((p) =>
    makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: "high",
      message: `Policy "${p.name}" on ${p.schema}.${p.table} allows ${p.command} for ${p.roles.join(", ")} with a condition that is always true.`,
      fix: "Limit the policy to the row's owner, e.g. using ((select auth.uid()) = user_id).",
      location: { file: ctx.sourceLabel },
      object: `${p.schema}.${p.table}`,
      symbol: p.name,
    }),
  );
}
