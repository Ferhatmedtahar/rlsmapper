import type { CallResult, Keys } from "../../dynamic/http.js";
import type { TablePlan } from "../../dynamic/seed/plan.js";
import type { TestUser } from "../../dynamic/users.js";
import type { Finding, Severity } from "../../findings/finding.js";

export interface DynamicContext {
  plan: TablePlan;
  /** The primary key value of the row seeded for user A. */
  rowKey: unknown;
  userA: TestUser;
  userB: TestUser;
  sourceLabel: string;
  publicTables: Set<string>;
  asUserB: (path: string, init?: { method?: "GET" | "PATCH" | "DELETE"; body?: unknown }) => Promise<CallResult>;
  asAnon: (path: string) => Promise<CallResult>;
  asAdmin: (path: string) => Promise<CallResult>;
  keys: Keys;
}

export interface DynamicRuleMeta {
  id: string;
  title: string;
  /** Plain name used in reports and ignore comments, e.g. no-user-check. */
  name: string;
  /** Report heading for one and for many findings. */
  headline: [string, string];
  /** One-line fix shown under the heading. */
  fix: string;
  severity: Severity;
  summary: string;
}

export interface DynamicRule {
  meta: DynamicRuleMeta;
  check: (ctx: DynamicContext) => Promise<Finding | null>;
}

export function rowPath(ctx: DynamicContext): string {
  const { table, keyColumn } = ctx.plan;
  return `/rest/v1/${table.name}?${encodeURIComponent(keyColumn)}=eq.${encodeURIComponent(String(ctx.rowKey))}`;
}
