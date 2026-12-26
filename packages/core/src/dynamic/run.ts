import type { Finding } from "../findings/finding.js";
import { sortFindings } from "../findings/gate.js";
import { loadConfig } from "../project/config.js";
import { DYNAMIC_RULES } from "../rules/dynamic/index.js";
import type { DynamicContext } from "../rules/dynamic/context.js";
import { loadSchema } from "../scan/load-schema.js";
import { inferOwnerColumns } from "../schema/ownership.js";
import { call, rowsOf, type Keys } from "./http.js";
import { assertLocalTarget } from "./local-target.js";
import { planSeeds, type Skipped, type TablePlan } from "./seed/plan.js";
import { createUser, deleteUser, type TestUser } from "./users.js";

export interface DynamicOptions {
  apiUrl: string;
  keys: Keys;
}

export interface DynamicResult {
  findings: Finding[];
  tested: string[];
  skipped: Skipped[];
}

async function seed(base: URL, keys: Keys, plan: TablePlan, owner: TestUser): Promise<unknown> {
  const res = await call(base, `/rest/v1/${plan.table.name}`, {
    method: "POST",
    key: keys.secret,
    schema: plan.table.schema,
    prefer: "return=representation",
    body: plan.row(owner.id),
  });
  return rowsOf(res)[0]?.[plan.keyColumn];
}

function contextFor(base: URL, keys: Keys, plan: TablePlan, rowKey: unknown, a: TestUser, b: TestUser, label: string, publicTables: Set<string>): DynamicContext {
  const schema = plan.table.schema;
  return {
    plan,
    rowKey,
    userA: a,
    userB: b,
    sourceLabel: label,
    publicTables,
    keys,
    asUserB: (path, init) => call(base, path, { key: keys.publishable, token: b.token, schema, ...init }),
    asAnon: (path) => call(base, path, { key: keys.publishable, schema }),
    asAdmin: (path) => call(base, path, { key: keys.secret, schema }),
  };
}

/** Signs two real users in to a local Supabase and checks that neither can reach the other's rows. */
export async function runDynamicTests(root: string, opts: DynamicOptions): Promise<DynamicResult> {
  const base = assertLocalTarget(opts.apiUrl);
  const { config } = loadConfig(root);
  const schema = await loadSchema(root, config, "auto");
  if (!schema.snapshot) throw new Error("No schema found. Add migrations or run rlsmapper pull first.");
  const owners = inferOwnerColumns(schema.snapshot, config.ownerColumns);
  const { plans, skipped } = planSeeds(schema.snapshot, owners);
  const publicTables = new Set(config.publicTables);

  const a = await createUser(base, opts.keys, "a");
  const b = await createUser(base, opts.keys, "b").catch(async (err) => {
    await deleteUser(base, opts.keys, a);
    throw err;
  });
  const findings: Finding[] = [];
  const tested: string[] = [];
  try {
    for (const plan of plans) {
      const name = `${plan.table.schema}.${plan.table.name}`;
      const rowKey = await seed(base, opts.keys, plan, a);
      if (rowKey === undefined) {
        skipped.push({ table: name, reason: "the seed row could not be inserted" });
        continue;
      }
      const ctx = contextFor(base, opts.keys, plan, rowKey, a, b, schema.label, publicTables);
      for (const rule of DYNAMIC_RULES) {
        const f = await rule.check(ctx);
        if (f) findings.push(f);
      }
      await call(base, `/rest/v1/${plan.table.name}?${plan.keyColumn}=eq.${encodeURIComponent(String(rowKey))}`, {
        method: "DELETE",
        key: opts.keys.secret,
        schema: plan.table.schema,
      });
      tested.push(name);
    }
  } finally {
    await deleteUser(base, opts.keys, a);
    await deleteUser(base, opts.keys, b);
  }
  return { findings: sortFindings(findings), tested, skipped };
}
