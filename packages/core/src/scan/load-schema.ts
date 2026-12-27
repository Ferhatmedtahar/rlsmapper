import type { RlsmapperConfig } from "../project/config.js";
import { findMigrationFiles } from "../project/migration-files.js";
import { DEFAULT_EXPOSED_SCHEMAS, readSupabaseConfig } from "../project/supabase-config.js";
import { cacheKey, readCachedSchema, writeCachedSchema } from "../schema/migrations/cache.js";
import { loadSchemaFromMigrations } from "../schema/migrations/replay.js";
import type { SchemaSnapshot } from "../schema/model.js";
import { readSnapshot, SNAPSHOT_PATH, snapshotAgeDays } from "../schema/snapshot/store.js";
import { summarizeReplayWarnings } from "./summarize-warnings.js";

export type SchemaMode = "auto" | "migrations" | "snapshot" | "none";

export interface LoadedSchema {
  snapshot: SchemaSnapshot | null;
  label: string;
  files: number;
  /** Short lines for people. */
  warnings: string[];
  /** Every replay error, for JSON output. */
  replayErrors: string[];
}

export function exposedSchemasFor(root: string, config: RlsmapperConfig): string[] {
  return config.exposedSchemas ?? readSupabaseConfig(root).exposedSchemas ?? DEFAULT_EXPOSED_SCHEMAS;
}

async function replayWithCache(root: string, files: string[], exposed: string[], useCache: boolean): Promise<SchemaSnapshot> {
  if (!useCache) return loadSchemaFromMigrations(root, files, exposed);
  const key = cacheKey(root, files, exposed);
  const cached = readCachedSchema(root, key);
  if (cached) return cached;
  const snapshot = await loadSchemaFromMigrations(root, files, exposed);
  writeCachedSchema(root, key, snapshot);
  return snapshot;
}

export async function loadSchema(root: string, config: RlsmapperConfig, mode: SchemaMode, useCache = false): Promise<LoadedSchema> {
  const none: LoadedSchema = { snapshot: null, label: "none", files: 0, warnings: [], replayErrors: [] };
  if (mode === "none") return none;
  const migrations = mode === "snapshot" ? [] : findMigrationFiles(root);
  if (migrations.length) {
    const snapshot = await replayWithCache(root, migrations, exposedSchemasFor(root, config), useCache);
    const dir = migrations[0]!.split("/").slice(0, -1).join("/");
    return { snapshot, label: dir, files: migrations.length, warnings: summarizeReplayWarnings(snapshot.warnings), replayErrors: snapshot.warnings };
  }
  if (mode === "migrations") return { ...none, warnings: ["No migration files found in supabase/migrations."] };
  const snapshot = readSnapshot(root);
  if (!snapshot) {
    return { ...none, warnings: ["No migrations and no schema snapshot, so only code rules ran. Run `rlsmapper pull` to read your live schema."] };
  }
  const age = snapshotAgeDays(snapshot);
  const warnings = age > 7 ? [`${SNAPSHOT_PATH} is ${Math.floor(age)} days old. Run \`rlsmapper pull\` to refresh it.`] : [];
  return { snapshot, label: SNAPSHOT_PATH, files: 1, warnings, replayErrors: [] };
}
