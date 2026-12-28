import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Project settings for what the tool can't infer. Plain JSON on purpose:
 * the scanner never runs code from the project it scans.
 */
export interface RlsmapperConfig {
  /** Names of project helpers that verify the user and stop when there is none, e.g. "requireUser". */
  guards: string[];
  /** Tables meant to be readable by anyone, as "schema.table" or "table" (public schema). */
  publicTables: string[];
  /** Owner column per table, for tables whose policies don't show it. */
  ownerColumns: Record<string, string>;
  /** Overrides the exposed schemas from supabase/config.toml. */
  exposedSchemas?: string[];
  /** Path prefixes (relative to the root) to leave out of the code scan. */
  ignorePaths: string[];
  /** Role names that mean "admin" in this project, e.g. "admin", "supervisor". */
  adminRoles: string[];
  /** Folder or route names that hold admin endpoints, e.g. "admin", "dashboard". */
  adminPaths: string[];
  /** Your own helpers that check the user's role, e.g. "requireAdmin". */
  roleGuards: string[];
}

export const CONFIG_FILE = "rlsmapper.config.json";

export const DEFAULT_CONFIG: RlsmapperConfig = {
  guards: [],
  publicTables: [],
  ownerColumns: {},
  ignorePaths: [],
  adminRoles: ["admin"],
  adminPaths: ["admin"],
  roleGuards: [],
};

export function loadConfig(root: string): { config: RlsmapperConfig; warnings: string[] } {
  const file = path.join(root, CONFIG_FILE);
  const warnings: string[] = [];
  if (!existsSync(file)) return { config: { ...DEFAULT_CONFIG }, warnings };
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`${CONFIG_FILE} is not valid JSON: ${(err as Error).message}`);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`${CONFIG_FILE} must contain a JSON object.`);
  }
  const obj = raw as Record<string, unknown>;
  const config: RlsmapperConfig = { ...DEFAULT_CONFIG, ownerColumns: {} };
  const known = new Set(["$schema", "guards", "publicTables", "ownerColumns", "exposedSchemas", "ignorePaths", "adminRoles", "adminPaths", "roleGuards"]);
  for (const key of Object.keys(obj)) {
    if (!known.has(key)) warnings.push(`${CONFIG_FILE}: unknown setting "${key}" was ignored.`);
  }
  config.guards = stringArray(obj.guards, "guards");
  config.publicTables = stringArray(obj.publicTables, "publicTables");
  config.ignorePaths = stringArray(obj.ignorePaths, "ignorePaths");
  if (obj.adminRoles !== undefined) config.adminRoles = stringArray(obj.adminRoles, "adminRoles");
  if (obj.adminPaths !== undefined) config.adminPaths = stringArray(obj.adminPaths, "adminPaths");
  config.roleGuards = stringArray(obj.roleGuards, "roleGuards");
  if (obj.exposedSchemas !== undefined) config.exposedSchemas = stringArray(obj.exposedSchemas, "exposedSchemas");
  if (obj.ownerColumns !== undefined) {
    if (!obj.ownerColumns || typeof obj.ownerColumns !== "object" || Array.isArray(obj.ownerColumns)) {
      throw new Error(`${CONFIG_FILE}: "ownerColumns" must map table names to column names.`);
    }
    for (const [table, col] of Object.entries(obj.ownerColumns)) {
      if (typeof col !== "string") throw new Error(`${CONFIG_FILE}: ownerColumns["${table}"] must be a string.`);
      config.ownerColumns[qualify(table)] = col;
    }
  }
  config.publicTables = config.publicTables.map(qualify);
  return { config, warnings };
}

function stringArray(v: unknown, name: string): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) {
    throw new Error(`${CONFIG_FILE}: "${name}" must be a list of strings.`);
  }
  return v as string[];
}

export function qualify(table: string): string {
  return table.includes(".") ? table : `public.${table}`;
}
