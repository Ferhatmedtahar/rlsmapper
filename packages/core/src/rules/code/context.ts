import type { Project } from "ts-morph";
import type { EndpointMap } from "../../endpoints/build-map.js";
import type { Finding, Severity } from "../../findings/finding.js";

export interface CodeContext {
  root: string;
  project: Project;
  map: EndpointMap;
  publicTables: Set<string>;
  ownerColumns: Map<string, string>;
  /** "schema.name" of security definer functions, from the schema. */
  definerFunctions: Set<string>;
  hasSchema: boolean;
  /** From the config: what counts as an admin route and as a role check. */
  admin: { roles: string[]; paths: string[]; roleGuards: string[] };
}

export interface CodeRuleMeta {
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

export interface CodeRule {
  meta: CodeRuleMeta;
  check: (ctx: CodeContext) => Finding[];
}
