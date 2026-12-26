import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeFinding } from "../findings/finding.js";
import { applySuppressions } from "./apply.js";

const finding = (line: number) =>
  makeFinding({ rule: "C03", title: "t", severity: "high", confidence: "high", message: "m", fix: "f", location: { file: "route.ts", line } });

function run(source: string, line: number) {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-sup-"));
  try {
    writeFileSync(path.join(root, "route.ts"), source);
    return applySuppressions(root, [finding(line)]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("applySuppressions", () => {
  it("suppresses with a reason on the line above", () => {
    const [f] = run("// rlsmapper-ignore C03: admin-only route\nquery();", 2);
    expect(f?.suppressed?.reason).toBe("admin-only route");
  });
  it("doesn't apply a suppression without a reason, and reports it", () => {
    const out = run("query(); // rlsmapper-ignore C03", 1);
    expect(out[0]?.suppressed).toBeUndefined();
    expect(out.map((f) => f.rule)).toContain("I01");
  });
  it("ignores comments for other rules", () => {
    expect(run("// rlsmapper-ignore C02: other\nquery();", 2)[0]?.suppressed).toBeUndefined();
  });
});
