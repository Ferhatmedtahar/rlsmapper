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
  severity: Severity;
  summary: string;
}

export interface DatabaseRule {
  meta: RuleMeta;
  check: (ctx: DatabaseContext) => Finding[];
}
