import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { SchemaSnapshot } from "../model.js";
import { SUPABASE_BOOTSTRAP_SQL } from "./bootstrap.js";

/**
 * The schema cache lives outside the repository on purpose: a cache file
 * committed by someone else could otherwise stand in for the real schema.
 */
function cacheDir(root: string): string {
  const modules = path.join(root, "node_modules");
  if (existsSync(modules)) return path.join(modules, ".cache", "rlsmapper");
  return path.join(tmpdir(), `rlsmapper-${createHash("sha256").update(root).digest("hex").slice(0, 12)}`);
}

export function cacheKey(root: string, files: string[], exposedSchemas: string[]): string {
  const hash = createHash("sha256").update(SUPABASE_BOOTSTRAP_SQL).update(exposedSchemas.join(","));
  for (const f of files) hash.update(f).update("\0").update(readFileSync(path.join(root, f))).update("\0");
  return hash.digest("hex");
}

export function readCachedSchema(root: string, key: string): SchemaSnapshot | null {
  const file = path.join(cacheDir(root), `${key}.json`);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as SchemaSnapshot;
  } catch {
    return null;
  }
}

export function writeCachedSchema(root: string, key: string, snapshot: SchemaSnapshot): void {
  try {
    const dir = cacheDir(root);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(path.join(dir, `${key}.json`), JSON.stringify(snapshot), { mode: 0o600 });
  } catch {
    // A cache that can't be written only makes the next run slower.
  }
}
