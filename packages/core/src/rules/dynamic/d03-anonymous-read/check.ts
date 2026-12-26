import { makeFinding, type Finding } from "../../../findings/finding.js";
import { rowsOf } from "../../../dynamic/http.js";
import type { DynamicContext } from "../context.js";
import { meta } from "./meta.js";

export async function check(ctx: DynamicContext): Promise<Finding | null> {
  const name = `${ctx.plan.table.schema}.${ctx.plan.table.name}`;
  if (ctx.publicTables.has(name)) return null;
  const rows = rowsOf(await ctx.asAnon(`/rest/v1/${ctx.plan.table.name}?select=*&limit=1`));
  if (!rows.length) return null;
  return makeFinding({
    rule: meta.id,
    title: meta.title,
    severity: meta.severity,
    confidence: "high",
    message: `Without signing in, the Data API returned rows from ${name}.`,
    fix: `Scope the SELECT policy TO authenticated, or list ${name} in publicTables if anyone may read it.`,
    location: { file: ctx.sourceLabel },
    object: name,
  });
}
