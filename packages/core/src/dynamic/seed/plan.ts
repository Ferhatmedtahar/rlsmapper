import type { SchemaSnapshot, TableInfo } from "../../schema/model.js";
import { sampleValue } from "./values.js";

export interface TablePlan {
  table: TableInfo;
  ownerColumn: string;
  keyColumn: string;
  /** Builds the row to insert for a given owner id. */
  row: (ownerId: string) => Record<string, unknown>;
  /** A text column B can try to change, if the table has one. */
  editableColumn?: string;
}

export interface Skipped {
  table: string;
  reason: string;
}

function planTable(table: TableInfo, ownerColumn: string): TablePlan | Skipped {
  const name = `${table.schema}.${table.name}`;
  const fixed = new Map<string, unknown>();
  for (const c of table.columns) {
    if (c.name === ownerColumn) continue;
    const required = c.notNull && !c.hasDefault;
    if (!required) continue;
    if (c.references && c.references !== "auth.users") return { table: name, reason: `${c.name} points to ${c.references}` };
    const value = sampleValue(c.type, Boolean(c.primaryKey));
    if (value === undefined) return { table: name, reason: `can't make up a value for ${c.name} (${c.type})` };
    fixed.set(c.name, c.references === "auth.users" ? null : value);
  }
  const key = table.columns.find((c) => c.primaryKey)?.name ?? ownerColumn;
  const editable = table.columns.find((c) => c.name !== ownerColumn && !c.primaryKey && /^(text|character varying)/.test(c.type))?.name;
  return {
    table,
    ownerColumn,
    keyColumn: key,
    ...(editable ? { editableColumn: editable } : {}),
    row: (ownerId) => {
      const row: Record<string, unknown> = { [ownerColumn]: ownerId };
      for (const [k, v] of fixed) row[k] = v === null ? ownerId : v;
      return row;
    },
  };
}

/** Tables the two-user test can seed: exposed, RLS on, with a known owner column and simple required columns. */
export function planSeeds(snapshot: SchemaSnapshot, owners: Map<string, string>): { plans: TablePlan[]; skipped: Skipped[] } {
  const plans: TablePlan[] = [];
  const skipped: Skipped[] = [];
  for (const table of snapshot.tables) {
    const name = `${table.schema}.${table.name}`;
    if (!snapshot.exposedSchemas.includes(table.schema) || !table.rlsEnabled) continue;
    const owner = owners.get(name);
    if (!owner) {
      skipped.push({ table: name, reason: "no owner column (add it to ownerColumns)" });
      continue;
    }
    const plan = planTable(table, owner);
    if ("reason" in plan) skipped.push(plan);
    else plans.push(plan);
  }
  return { plans, skipped };
}
