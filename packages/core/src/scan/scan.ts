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
  /** Called as each step starts, moves and ends, for a spinner. */
  onProgress?: (event: ScanProgress) => void;
}

export interface ScanProgress {
  step: "schema" | "code" | "endpoints" | "checks";
  status: "start" | "progress" | "done";
  done?: number;
  total?: number;
  detail?: string;
}

export interface ScanResult {
  root: string;
  findings: Finding[];
  endpoints: Endpoint[];
  schema: Omit<LoadedSchema, "snapshot"> & { tables: number; policies: number };
  warnings: string[];
  durationMs: number;
}

export async function scan(root: string, options: ScanOptions = {}): Promise<ScanResult> {
  const started = Date.now();
  const report = options.onProgress ?? (() => {});
  const { config, warnings } = loadConfig(root);
  report({ step: "schema", status: "start" });
  const schema = await loadSchema(root, config, options.schema ?? "auto", options.cacheSchema ?? false);
  report({ step: "schema", status: "done", detail: schema.snapshot ? `${schema.snapshot.tables.length} tables` : "none found" });
  const publicTables = new Set(config.publicTables);
  const configOwners = new Map(Object.entries(config.ownerColumns));
  const ownerColumns = schema.snapshot ? inferOwnerColumns(schema.snapshot, config.ownerColumns) : configOwners;

  report({ step: "code", status: "start" });
  const { project, files } = loadProject(root, config.ignorePaths, (done, total) => report({ step: "code", status: "progress", done, total }));
  report({ step: "code", status: "done", detail: `${files.length} files` });
  const edgeConfig = readSupabaseConfig(root).functions;
  report({ step: "endpoints", status: "start" });
  const map = buildEndpointMap(project, {
    root,
    guardNames: config.guards,
    ownerColumns,
    verifyJwt: (name) => edgeConfig[name]?.verifyJwt ?? true,
    onFile: (done, total) => report({ step: "endpoints", status: "progress", done, total }),
  });
  report({ step: "endpoints", status: "done", detail: `${map.endpoints.length} endpoints` });

  report({ step: "checks", status: "start" });
  const dbFindings = schema.snapshot && options.includeDatabase !== false
    ? runDatabaseRules({ snapshot: schema.snapshot, sourceLabel: schema.label, publicTables })
    : [];
  const definerFunctions = new Set(
    (schema.snapshot?.functions ?? []).filter((f) => f.securityDefiner).map((f) => `${f.schema}.${f.name}`),
  );
  let codeFindings = runCodeRules({ root, project, map, publicTables, ownerColumns, definerFunctions, hasSchema: !!schema.snapshot, admin: { roles: config.adminRoles, paths: config.adminPaths, roleGuards: config.roleGuards } });
  if (options.onlyFiles) {
    const only = new Set(options.onlyFiles);
    codeFindings = codeFindings.filter((f) => !f.location || only.has(f.location.file));
  }

  const { snapshot, ...schemaInfo } = schema;
  const findings = sortFindings(
    applyBaseline(applySuppressions(root, [...dbFindings, ...codeFindings]), options.useBaseline === false ? null : readBaseline(root)),
  );
  report({ step: "checks", status: "done", detail: `${findings.length} findings` });
  return {
    root,
    findings,
    endpoints: map.endpoints,
    schema: { ...schemaInfo, tables: snapshot?.tables.length ?? 0, policies: snapshot?.policies.length ?? 0 },
    warnings,
    durationMs: Date.now() - started,
  };
}
