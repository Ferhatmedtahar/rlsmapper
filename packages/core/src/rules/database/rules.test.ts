import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { replayInProcess as loadSchemaFromMigrations } from "../../schema/migrations/replay-in-process.js";
import { DATABASE_RULES } from "./index.js";

const here = path.dirname(fileURLToPath(import.meta.url));

async function findingsFor(ruleFolder: string, fixture: "bad" | "safe") {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-"));
  try {
    mkdirSync(path.join(root, "supabase/migrations"), { recursive: true });
    const sql = readFileSync(path.join(here, ruleFolder, "fixtures", `${fixture}.sql`), "utf8");
    writeFileSync(path.join(root, "supabase/migrations/0001_init.sql"), sql);
    const snapshot = await loadSchemaFromMigrations(root, ["supabase/migrations/0001_init.sql"], ["public"]);
    expect(snapshot.warnings).toEqual([]);
    const rule = DATABASE_RULES.find((r) => ruleFolder.startsWith(r.meta.id.toLowerCase()))!;
    return rule.check({ snapshot, sourceLabel: "migrations", publicTables: new Set() });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const folders = DATABASE_RULES.map((r) => r.meta.id.toLowerCase());
const ruleDirs = (await import("node:fs")).readdirSync(here).filter((d) => folders.some((f) => d.startsWith(`${f}-`)));

describe.each(ruleDirs)("%s", (dir) => {
  it("fires on the bad fixture", async () => {
    expect((await findingsFor(dir, "bad")).length).toBeGreaterThan(0);
  });
  it("stays quiet on the safe fixture", async () => {
    expect(await findingsFor(dir, "safe")).toEqual([]);
  });
});
