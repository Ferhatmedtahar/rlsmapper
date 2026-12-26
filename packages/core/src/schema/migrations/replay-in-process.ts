import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { SUPABASE_BOOTSTRAP_SQL } from "./bootstrap.js";
import { extensionName, PGLITE_EXTENSIONS, SUPPORTED_EXTENSIONS } from "./extensions.js";
import { readCatalog } from "../catalog/read-catalog.js";
import type { SchemaSnapshot } from "../model.js";
import { splitSql } from "./split.js";

/** Statements that would change the replay session rather than the schema. */
const SKIP = [
  /^(begin|start\s+transaction|commit|end|rollback|savepoint|release)\b/i,
  /^(set|reset)\s+(local\s+|session\s+)?role\b/i,
  /^set\s+session\s+authorization\b/i,
  /^(set|reset)\s+(local\s+|session\s+)?search_path\b/i,
  /^select\s+pg_catalog\.set_config\s*\(\s*'search_path'/i,
];

/** Replays migration files into an in-memory Postgres (PGlite, WebAssembly). */
export async function replayInProcess(
  root: string,
  files: string[],
  exposedSchemas: string[],
): Promise<SchemaSnapshot> {
  const db = new PGlite({ extensions: PGLITE_EXTENSIONS });
  try {
    await db.exec(SUPABASE_BOOTSTRAP_SQL);
    const warnings: string[] = [];
    for (const rel of files) {
      const sql = readFileSync(path.join(root, rel), "utf8");
      const statements = splitSql(sql);
      for (let i = 0; i < statements.length; i++) {
        const stmt = stripLeadingComments(statements[i]!);
        if (SKIP.some((re) => re.test(stmt))) continue;
        const ext = extensionName(stmt);
        if (ext && !SUPPORTED_EXTENSIONS.has(ext)) continue;
        try {
          await db.exec(stmt);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          warnings.push(`${rel} statement ${i + 1}: ${msg.split("\n")[0]}`);
        }
      }
      // A migration may change search_path for its own statements; reset it.
      await db.exec(`set search_path = "$user", public, extensions;`);
    }
    return await readCatalog(db, { source: "migrations", exposedSchemas, warnings });
  } finally {
    await db.close();
  }
}

function stripLeadingComments(stmt: string): string {
  return stmt.replace(/^(\s*(--[^\n]*\n|\/\*[\s\S]*?\*\/))*\s*/, "");
}
