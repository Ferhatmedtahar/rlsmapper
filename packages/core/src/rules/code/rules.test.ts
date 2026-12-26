import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { scan } from "../../scan/scan.js";
import { CODE_RULES } from "./index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ruleDirs = readdirSync(here).filter((d) => CODE_RULES.some((r) => d.startsWith(`${r.meta.id.toLowerCase()}-`)));

async function rulesFired(dir: string, side: "bad" | "safe") {
  const result = await scan(path.join(here, dir, "fixtures", side));
  return result.findings.map((f) => f.rule);
}

describe.each(ruleDirs)("%s", (dir) => {
  const id = dir.split("-")[0]!.toUpperCase();
  it("fires on the bad fixture", async () => {
    expect(await rulesFired(dir, "bad")).toContain(id);
  });
  it("stays quiet on the safe fixture", async () => {
    expect(await rulesFired(dir, "safe")).not.toContain(id);
  });
});
