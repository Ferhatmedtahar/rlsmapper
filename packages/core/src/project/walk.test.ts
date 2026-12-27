import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { walkFiles } from "./walk.js";

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((r) => rmSync(r, { recursive: true, force: true })));

function repo(): string {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-walk-"));
  roots.push(root);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, stdio: "ignore" });
  git("init", "-q");
  git("config", "user.email", "test@example.test");
  git("config", "user.name", "test");
  mkdirSync(path.join(root, "app"), { recursive: true });
  writeFileSync(path.join(root, "app/route.ts"), "export {}");
  writeFileSync(path.join(root, ".gitignore"), "generated/\n.env.local\n");
  writeFileSync(path.join(root, ".env.local"), "NEXT_PUBLIC_X=1\n");
  git("add", "-A");
  git("commit", "-q", "-m", "init");
  git("worktree", "add", "-q", ".claude/worktrees/side", "-b", "side");
  mkdirSync(path.join(root, "generated"));
  writeFileSync(path.join(root, "generated/client.ts"), "export {}");
  return root;
}

describe("walkFiles", () => {
  it("skips git worktrees, .claude and gitignored files", () => {
    const root = repo();
    expect(walkFiles(root, (f) => f.endsWith(".ts"))).toEqual(["app/route.ts"]);
  });
  it("still finds a gitignored .env file when asked to", () => {
    const root = repo();
    expect(walkFiles(root, (f) => f.includes(".env"), { respectGitignore: false })).toEqual([".env.local"]);
  });
  it("skips a nested checkout even outside .claude", () => {
    const root = repo();
    execFileSync("git", ["worktree", "add", "-q", "copy", "-b", "copy"], { cwd: root, stdio: "ignore" });
    expect(walkFiles(root, (f) => f.endsWith(".ts"), { respectGitignore: false })).toEqual(["app/route.ts", "generated/client.ts"]);
  });
});
