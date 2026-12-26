import { makeFinding, type Finding } from "../../../findings/finding.js";
import { rowsOf } from "../../../dynamic/http.js";
import { rowPath, type DynamicContext } from "../context.js";
import { meta } from "./meta.js";

async function changed(ctx: DynamicContext): Promise<boolean> {
  const column = ctx.plan.editableColumn ?? ctx.plan.ownerColumn;
  const value = ctx.plan.editableColumn ? "rlsmapper-changed" : ctx.userB.id;
  await ctx.asUserB(rowPath(ctx), { method: "PATCH", body: { [column]: value } });
  const after = rowsOf(await ctx.asAdmin(`${rowPath(ctx)}&select=*`))[0];
  return after?.[column] === value;
}

async function deleted(ctx: DynamicContext): Promise<boolean> {
  await ctx.asUserB(rowPath(ctx), { method: "DELETE" });
  return rowsOf(await ctx.asAdmin(`${rowPath(ctx)}&select=*`)).length === 0;
}

export async function check(ctx: DynamicContext): Promise<Finding | null> {
  const name = `${ctx.plan.table.schema}.${ctx.plan.table.name}`;
  const what = (await changed(ctx)) ? "update" : (await deleted(ctx)) ? "delete" : null;
  if (!what) return null;
  return makeFinding({
    rule: meta.id,
    title: meta.title,
    severity: meta.severity,
    confidence: "high",
    message: `Signed in as another user, an ${what} reached user A's row in ${name}.`,
    fix: `Scope UPDATE and DELETE policies to the owner: using ((select auth.uid()) = ${ctx.plan.ownerColumn}), and add the same WITH CHECK on UPDATE.`,
    location: { file: ctx.sourceLabel },
    object: name,
    symbol: what,
  });
}
