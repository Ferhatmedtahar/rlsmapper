import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadSchemaFromMigrations } from "./replay.js";

function project(sql: string) {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-replay-"));
  mkdirSync(path.join(root, "supabase/migrations"), { recursive: true });
  writeFileSync(path.join(root, "supabase/migrations/0001.sql"), sql);
  return root;
}

describe("loadSchemaFromMigrations", () => {
  it("replays in a worker and returns the schema", async () => {
    const root = project("create table public.t (id int); alter table public.t enable row level security;");
    try {
      const snapshot = await loadSchemaFromMigrations(root, ["supabase/migrations/0001.sql"], ["public"]);
      expect(snapshot.tables.map((t) => [t.name, t.rlsEnabled])).toEqual([["t", true]]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("stops a migration that never ends", async () => {
    const root = project("do $$ begin loop perform 1; end loop; end $$;");
    try {
      await expect(loadSchemaFromMigrations(root, ["supabase/migrations/0001.sql"], ["public"], 3000)).rejects.toThrow(/longer than 3 s/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
