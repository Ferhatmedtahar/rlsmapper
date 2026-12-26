import type { SchemaSnapshot } from "../model.js";

export interface DriftItem {
  kind: "added" | "removed" | "changed";
  object: string;
  detail: string;
}

type Keyed = Map<string, string>;

function keyed<T>(items: T[], key: (t: T) => string, value: (t: T) => unknown): Keyed {
  return new Map(items.map((t) => [key(t), JSON.stringify(value(t))]));
}

function diff(label: string, before: Keyed, after: Keyed): DriftItem[] {
  const out: DriftItem[] = [];
  for (const [k, v] of after) {
    if (!before.has(k)) out.push({ kind: "added", object: k, detail: `${label} added` });
    else if (before.get(k) !== v) out.push({ kind: "changed", object: k, detail: `${label} changed` });
  }
  for (const k of before.keys()) if (!after.has(k)) out.push({ kind: "removed", object: k, detail: `${label} removed` });
  return out;
}

/** What differs between the committed snapshot and the live schema, ignoring when each was made. */
export function compareSnapshots(committed: SchemaSnapshot, live: SchemaSnapshot): DriftItem[] {
  const tables = (s: SchemaSnapshot) =>
    keyed(s.tables, (t) => `${t.schema}.${t.name}`, (t) => [t.rlsEnabled, t.rlsForced, t.anonPrivileges, t.authenticatedPrivileges, t.columns]);
  const policies = (s: SchemaSnapshot) =>
    keyed(s.policies, (p) => `${p.schema}.${p.table} "${p.name}"`, (p) => [p.command, p.roles, p.permissive, p.using, p.withCheck]);
  const functions = (s: SchemaSnapshot) =>
    keyed(s.functions, (f) => `${f.schema}.${f.name}(${f.args})`, (f) => [f.securityDefiner, f.searchPath, f.anonCanExecute, f.authenticatedCanExecute, f.bodyReadsCaller]);
  const views = (s: SchemaSnapshot) => keyed(s.views, (v) => `${v.schema}.${v.name}`, (v) => [v.securityInvoker, v.anonCanSelect, v.authenticatedCanSelect]);
  return [
    ...diff("table", tables(committed), tables(live)),
    ...diff("policy", policies(committed), policies(live)),
    ...diff("function", functions(committed), functions(live)),
    ...diff("view", views(committed), views(live)),
  ];
}
