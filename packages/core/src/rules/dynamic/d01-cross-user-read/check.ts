import { makeFinding, type Finding } from "../../../findings/finding.js";
import { rowsOf } from "../../../dynamic/http.js";
import { rowPath, type DynamicContext } from "../context.js";
import { meta } from "./meta.js";

export async function check(ctx: DynamicContext): Promise<Finding | null> {
  const name = `${ctx.plan.table.schema}.${ctx.plan.table.name}`;
  if (ctx.publicTables.has(name)) return null;
  const rows = rowsOf(await ctx.asUserB(`${rowPath(ctx)}&select=*`));
  if (!rows.length) return null;
  return makeFinding({
    rule: meta.id,
    title: meta.title,
    severity: meta.severity,
    confidence: "high",
    message: `Signed in as another user, the Data API returned user A's row from ${name}.`,
    fix: `Add a SELECT policy such as using ((select auth.uid()) = ${ctx.plan.ownerColumn}), and remove any broader one.`,
    location: { file: ctx.sourceLabel },
    object: name,
  });
}
