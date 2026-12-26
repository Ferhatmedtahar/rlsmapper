import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { walkFiles } from "./walk.js";

/**
 * The project's supabase folder: ./supabase, or in a monorepo the one folder
 * found a few levels down (for example apps/database/supabase).
 */
export function findSupabaseDir(root: string): string | null {
  const direct = path.join(root, "supabase");
  if (existsSync(direct) && statSync(direct).isDirectory()) return "supabase";
  const configs = walkFiles(root, (rel) => /(^|\/)supabase\/config\.toml$/.test(rel) && rel.split("/").length <= 5);
  const dirs = [...new Set(configs.map((c) => c.slice(0, -"/config.toml".length)))];
  return dirs.length === 1 ? dirs[0]! : null;
}
