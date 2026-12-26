import type { PolicyInfo, SchemaSnapshot } from "./model.js";

const UID = String.raw`\(?\s*(?:\(\s*select\s+auth\.uid\(\)(?:\s+as\s+\w+)?\s*\)|auth\.uid\(\))\s*\)?`;
const COL = String.raw`\(?\s*"?([a-z_][a-z0-9_]*)"?\s*\)?`;
const LEFT = new RegExp(String.raw`${UID}\s*=\s*${COL}`, "gi");
const RIGHT = new RegExp(String.raw`${COL}\s*=\s*${UID}`, "gi");

/** Columns compared with auth.uid() in a policy expression. */
export function ownerColumnsInExpression(expr: string | null): string[] {
  if (!expr) return [];
  const cols = new Set<string>();
  for (const re of [LEFT, RIGHT]) {
    re.lastIndex = 0;
    for (const m of expr.matchAll(re)) {
      const col = m[1]?.toLowerCase();
      if (col && col !== "select" && col !== "uid" && col !== "auth") cols.add(col);
    }
  }
  return [...cols];
}

/**
 * The owner column of each table, inferred from its policies:
 * if a policy says user_id = auth.uid(), user_id is the owner column.
 * Returns a map of "schema.table" to column name.
 */
export function inferOwnerColumns(snapshot: SchemaSnapshot, overrides: Record<string, string> = {}): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const p of snapshot.policies) {
    const key = `${p.schema}.${p.table}`;
    for (const col of [...ownerColumnsInExpression(p.using), ...ownerColumnsInExpression(p.withCheck)]) {
      const m = counts.get(key) ?? new Map<string, number>();
      m.set(col, (m.get(col) ?? 0) + 1);
      counts.set(key, m);
    }
  }
  const out = new Map<string, string>();
  for (const [table, m] of counts) {
    const best = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best) out.set(table, best[0]);
  }
  for (const [table, col] of Object.entries(overrides)) out.set(table, col);
  return out;
}

export function policyAppliesToAnon(p: PolicyInfo): boolean {
  return p.roles.includes("public") || p.roles.includes("anon");
}

export function policyAppliesToClients(p: PolicyInfo): boolean {
  return policyAppliesToAnon(p) || p.roles.includes("authenticated");
}
