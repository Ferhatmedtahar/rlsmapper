import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { PolicyInfo, TableInfo } from "../../../schema/model.js";
import { ownerColumnsInExpression } from "../../../schema/ownership.js";
import type { DatabaseContext } from "../context.js";
import { PRIVILEGE_COLUMNS } from "./data.js";
import { meta } from "./meta.js";

function ownerCanUpdate(table: TableInfo, policies: PolicyInfo[]): boolean {
  return policies.some(
    (p) =>
      p.schema === table.schema &&
      p.table === table.name &&
      (p.command === "UPDATE" || p.command === "ALL") &&
      ownerColumnsInExpression(p.using).length > 0,
  );
}

export function check(ctx: DatabaseContext): Finding[] {
  const { snapshot } = ctx;
  return snapshot.tables
    .filter((t) => snapshot.exposedSchemas.includes(t.schema) && t.rlsEnabled)
    .filter((t) => ownerCanUpdate(t, snapshot.policies))
    .flatMap((t) =>
      t.columns
        .filter((c) => PRIVILEGE_COLUMNS.includes(c.name.toLowerCase()) && c.authenticatedCanUpdate)
        .map((c) =>
          makeFinding({
            rule: meta.id,
            title: meta.title,
            severity: meta.severity,
            confidence: "low",
            message: `Users can update their own row in ${t.schema}.${t.name}, including the ${c.name} column.`,
            fix: `revoke update (${c.name}) on ${t.schema}.${t.name} from authenticated; or grant update only on the columns users may change.`,
            location: { file: ctx.sourceLabel },
            object: `${t.schema}.${t.name}`,
            symbol: c.name,
          }),
        ),
    );
}
