import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: DatabaseContext): Finding[] {
  const { snapshot, publicTables } = ctx;
  return snapshot.views
    .filter((v) => snapshot.exposedSchemas.includes(v.schema) && !v.securityInvoker)
    .filter((v) => !publicTables.has(`${v.schema}.${v.name}`))
    .map((v) => {
      const view = `${v.schema}.${v.name}`;
      const readable = v.anonCanSelect || v.authenticatedCanSelect;
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: readable ? "high" : "medium",
        message: `${view} runs with its owner's rights and ignores RLS${readable ? ", and clients can select from it" : ""}.`,
        fix: `alter view ${view} set (security_invoker = true);`,
        location: { file: ctx.sourceLabel },
        object: view,
      });
    });
}
