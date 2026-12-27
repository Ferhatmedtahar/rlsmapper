import type { Finding, Severity } from "../../findings/finding.js";
import type { SchemaSnapshot } from "../../schema/model.js";

export interface DatabaseContext {
  snapshot: SchemaSnapshot;
  sourceLabel: string;
  publicTables: Set<string>;
}

export interface RuleMeta {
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

export interface DatabaseRule {
  meta: RuleMeta;
  check: (ctx: DatabaseContext) => Finding[];
}
