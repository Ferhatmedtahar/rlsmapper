import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeFinding } from "../findings/finding.js";
import { isBlocking } from "../findings/gate.js";
import { applyBaseline } from "./apply.js";
import { readBaseline, writeBaseline } from "./store.js";

const finding = (object: string) =>
  makeFinding({ rule: "C02", title: "t", severity: "high", confidence: "high", message: "m", fix: "f", location: { file: "a.ts", line: 3 }, object });

describe("baseline", () => {
  it("keeps known findings from blocking and lets new ones through", () => {
    const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-base-"));
    try {
      writeBaseline(root, [finding("public.notes")]);
      const out = applyBaseline([finding("public.notes"), finding("public.profiles")], readBaseline(root));
      expect(out.map((f) => isBlocking(f))).toEqual([false, true]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it("ignores the line number, so moving code keeps the match", () => {
    const moved = makeFinding({ ...finding("public.notes"), location: { file: "a.ts", line: 40 } });
    expect(moved.fingerprint).toBe(finding("public.notes").fingerprint);
  });
});
