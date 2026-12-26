import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { runInit } from "./command.js";

function inTemp(fn: (root: string) => void) {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-init-"));
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  try {
    fn(root);
  } finally {
    spy.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
}

describe("init", () => {
  it("writes the pull request workflow, and the nightly one when asked", () => {
    inTemp((root) => {
      runInit([root, "--nightly"]);
      expect(existsSync(path.join(root, ".github/workflows/rlsmapper.yml"))).toBe(true);
      expect(readFileSync(path.join(root, ".github/workflows/rlsmapper-nightly.yml"), "utf8")).toMatch(/check-live-schema/);
    });
  });
  it("never replaces an existing workflow without --force", () => {
    inTemp((root) => {
      mkdirSync(path.join(root, ".github/workflows"), { recursive: true });
      writeFileSync(path.join(root, ".github/workflows/rlsmapper.yml"), "mine");
      runInit([root]);
      expect(readFileSync(path.join(root, ".github/workflows/rlsmapper.yml"), "utf8")).toBe("mine");
    });
  });
});
