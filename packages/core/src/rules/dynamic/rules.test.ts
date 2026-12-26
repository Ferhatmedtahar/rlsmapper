import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { startFakeSupabase } from "../../../test/fake-supabase.js";
import { runDynamicTests } from "../../dynamic/run.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ruleDirs = readdirSync(here).filter((d) => /^d\d\d-/.test(d));

async function rulesFired(dir: string, side: "bad" | "safe") {
  const sql = readFileSync(path.join(here, dir, "fixtures", `${side}.sql`), "utf8");
  const project = mkdtempSync(path.join(tmpdir(), "rlsmapper-dyn-"));
  mkdirSync(path.join(project, "supabase/migrations"), { recursive: true });
  writeFileSync(path.join(project, "supabase/migrations/0001.sql"), sql);
  const fake = await startFakeSupabase(sql);
  try {
    const result = await runDynamicTests(project, { apiUrl: fake.url, keys: fake.keys });
    expect(result.tested).toEqual(["public.notes"]);
    return result.findings.map((f) => f.rule);
  } finally {
    await fake.close();
    rmSync(project, { recursive: true, force: true });
  }
}

describe.each(ruleDirs)("%s", (dir) => {
  const id = dir.slice(0, 3).toUpperCase();
  it("fires against the bad policies", async () => {
    expect(await rulesFired(dir, "bad")).toContain(id);
  });
  it("stays quiet against the safe policies", async () => {
    expect(await rulesFired(dir, "safe")).not.toContain(id);
  });
});

describe("target", () => {
  it("refuses anything but a local Supabase", async () => {
    const run = runDynamicTests(here, { apiUrl: "https://abc.supabase.co", keys: { publishable: "p", secret: "s" } });
    await expect(run).rejects.toThrow(/only runs against a local Supabase/);
  });
});
