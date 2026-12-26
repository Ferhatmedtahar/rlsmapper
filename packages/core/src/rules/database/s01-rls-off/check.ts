import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: DatabaseContext): Finding[] {
  const { snapshot } = ctx;
  return snapshot.tables
    .filter((t) => snapshot.exposedSchemas.includes(t.schema) && !t.rlsEnabled)
    .map((t) => {
      const privileges = [...new Set([...t.anonPrivileges, ...t.authenticatedPrivileges])];
      const table = `${t.schema}.${t.name}`;
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: privileges.length ? "high" : "medium",
        message: privileges.length
          ? `${table} has RLS off, and clients can ${privileges.join(", ")} it through the Data API.`
          : `${table} has RLS off in an exposed schema.`,
        fix: `alter table ${table} enable row level security; then add policies for the access you want.`,
        location: { file: ctx.sourceLabel },
        object: table,
      });
    });
}
