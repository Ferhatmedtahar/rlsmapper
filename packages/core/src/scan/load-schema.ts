import type { RlsmapperConfig } from "../project/config.js";
import { findMigrationFiles } from "../project/migration-files.js";
import { DEFAULT_EXPOSED_SCHEMAS, readSupabaseConfig } from "../project/supabase-config.js";
import { loadSchemaFromMigrations } from "../schema/migrations/replay.js";
import type { SchemaSnapshot } from "../schema/model.js";
import { readSnapshot, SNAPSHOT_PATH, snapshotAgeDays } from "../schema/snapshot/store.js";

export type SchemaMode = "auto" | "migrations" | "snapshot" | "none";

export interface LoadedSchema {
  snapshot: SchemaSnapshot | null;
  label: string;
  files: number;
  warnings: string[];
}

export function exposedSchemasFor(root: string, config: RlsmapperConfig): string[] {
  return config.exposedSchemas ?? readSupabaseConfig(root).exposedSchemas ?? DEFAULT_EXPOSED_SCHEMAS;
}

export async function loadSchema(root: string, config: RlsmapperConfig, mode: SchemaMode): Promise<LoadedSchema> {
  const none: LoadedSchema = { snapshot: null, label: "none", files: 0, warnings: [] };
  if (mode === "none") return none;
  const migrations = mode === "snapshot" ? [] : findMigrationFiles(root);
  if (migrations.length) {
    const snapshot = await loadSchemaFromMigrations(root, migrations, exposedSchemasFor(root, config));
    const dir = migrations[0]!.split("/").slice(0, -1).join("/");
    return { snapshot, label: dir, files: migrations.length, warnings: snapshot.warnings };
  }
  if (mode === "migrations") return { ...none, warnings: ["No migration files found in supabase/migrations."] };
  const snapshot = readSnapshot(root);
  if (!snapshot) {
    return { ...none, warnings: ["No migrations and no schema snapshot, so only code rules ran. Run `rlsmapper pull` to read your live schema."] };
  }
  const age = snapshotAgeDays(snapshot);
  const warnings = age > 7 ? [`${SNAPSHOT_PATH} is ${Math.floor(age)} days old. Run \`rlsmapper pull\` to refresh it.`] : [];
  return { snapshot, label: SNAPSHOT_PATH, files: 1, warnings };
}
