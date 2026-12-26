import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DataCall } from "../../../endpoints/model.js";
import type { CodeContext } from "../context.js";
import { privilegedCalls, targetLabel } from "../privileged-calls.js";
import { meta } from "./meta.js";

function ownerUnknown(ctx: CodeContext, call: DataCall): boolean {
  const table = `${call.schema}.${call.target}`;
  return call.target !== null && !call.ownerGuessed && !ctx.ownerColumns.has(table) && !ctx.publicTables.has(table);
}

export function check(ctx: CodeContext): Finding[] {
  return privilegedCalls(
    ctx.map.endpoints,
    ({ call }) =>
      call.kind === "table" &&
      call.guard === "verified" &&
      (call.ownerValue === "missing" || call.ownerValue === "unknown" || ownerUnknown(ctx, call)),
  ).map(({ endpoint, call }) => {
    const column = ctx.ownerColumns.get(`${call.schema}.${call.target}`);
    const inserting = call.operations.some((o) => o === "insert" || o === "upsert");
    const confidence = !column ? "low" : call.ownerValue === "missing" ? (inserting ? "medium" : "high") : "low";
    const message = !column
      ? `Uses the secret key on ${targetLabel(call)}, and its owner column is unknown, so the tool can't tell if the query is limited to the user.`
      : call.ownerValue === "missing"
        ? `Uses the secret key on ${targetLabel(call)} without ${inserting ? "setting" : "filtering on"} ${column}, so it can touch other users' rows.`
        : `Uses the secret key on ${targetLabel(call)}, but the tool can't tell where the ${column} value comes from.`;
    return makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence,
      message,
      fix: column
        ? `Add .eq('${column}', user.id) to the query, or set ${column}: user.id on insert.`
        : `Add the table to ownerColumns in rlsmapper.config.json, or to publicTables if anyone may read it.`,
      location: { file: call.file, line: call.line },
      endpoint: endpoint.label,
      symbol: endpoint.entry.name,
      object: `${call.schema}.${call.target}`,
    });
  });
}
