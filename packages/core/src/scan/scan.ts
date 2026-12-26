import { buildEndpointMap } from "../endpoints/build-map.js";
import type { Endpoint } from "../endpoints/model.js";
import { loadProject } from "../endpoints/project.js";
import type { Finding } from "../findings/finding.js";
import { sortFindings } from "../findings/gate.js";
import { loadConfig } from "../project/config.js";
import { readSupabaseConfig } from "../project/supabase-config.js";
import { runCodeRules } from "../rules/code/index.js";
import { runDatabaseRules } from "../rules/database/index.js";
import { inferOwnerColumns } from "../schema/ownership.js";
import { applyBaseline } from "../baseline/apply.js";
import { readBaseline } from "../baseline/store.js";
import { applySuppressions } from "../suppressions/apply.js";
import { loadSchema, type LoadedSchema, type SchemaMode } from "./load-schema.js";

export interface ScanOptions {
  schema?: SchemaMode;
  /** Limit code findings to these files (relative paths), e.g. staged files. */
  onlyFiles?: string[];
  /** Set false to skip database findings, e.g. when no migration changed. */
  includeDatabase?: boolean;
  /** Set false to ignore .rlsmapper/baseline.json. */
  useBaseline?: boolean;
  /** Reuse a replayed schema when the migrations haven't changed (pre-commit hook). */
  cacheSchema?: boolean;
}

export interface ScanResult {
  root: string;
  findings: Finding[];
  endpoints: Endpoint[];
  schema: Omit<LoadedSchema, "snapshot"> & { tables: number; policies: number };
  warnings: string[];
}

export async function scan(root: string, options: ScanOptions = {}): Promise<ScanResult> {
  const { config, warnings } = loadConfig(root);
  const schema = await loadSchema(root, config, options.schema ?? "auto", options.cacheSchema ?? false);
  const publicTables = new Set(config.publicTables);
  const configOwners = new Map(Object.entries(config.ownerColumns));
  const ownerColumns = schema.snapshot ? inferOwnerColumns(schema.snapshot, config.ownerColumns) : configOwners;

  const dbFindings = schema.snapshot && options.includeDatabase !== false
    ? runDatabaseRules({ snapshot: schema.snapshot, sourceLabel: schema.label, publicTables })
    : [];

  const { project } = loadProject(root, config.ignorePaths);
  const edgeConfig = readSupabaseConfig(root).functions;
  const map = buildEndpointMap(project, {
    root,
    guardNames: config.guards,
    ownerColumns,
    verifyJwt: (name) => edgeConfig[name]?.verifyJwt ?? true,
  });
  const definerFunctions = new Set(
    (schema.snapshot?.functions ?? []).filter((f) => f.securityDefiner).map((f) => `${f.schema}.${f.name}`),
  );
  let codeFindings = runCodeRules({ root, project, map, publicTables, ownerColumns, definerFunctions, hasSchema: !!schema.snapshot });
  if (options.onlyFiles) {
    const only = new Set(options.onlyFiles);
    codeFindings = codeFindings.filter((f) => !f.location || only.has(f.location.file));
  }

  const { snapshot, ...schemaInfo } = schema;
  return {
    root,
    findings: sortFindings(
      applyBaseline(applySuppressions(root, [...dbFindings, ...codeFindings]), options.useBaseline === false ? null : readBaseline(root)),
    ),
    endpoints: map.endpoints,
    schema: { ...schemaInfo, tables: snapshot?.tables.length ?? 0, policies: snapshot?.policies.length ?? 0 },
    warnings,
  };
}
