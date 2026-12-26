import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { findSupabaseDir } from "./supabase-dir.js";

/** Migration files in replay order: supabase/migrations, else supabase/schemas. */
export function findMigrationFiles(root: string): string[] {
  const base = findSupabaseDir(root);
  if (!base) return [];
  for (const dir of [`${base}/migrations`, `${base}/schemas`]) {
    const abs = path.join(root, dir);
    if (!existsSync(abs) || !statSync(abs).isDirectory()) continue;
    const files = readdirSync(abs, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.isSymbolicLink() && e.name.endsWith(".sql"))
      .map((e) => `${dir}/${e.name}`)
      .sort();
    if (files.length) return files;
  }
  return [];
}
