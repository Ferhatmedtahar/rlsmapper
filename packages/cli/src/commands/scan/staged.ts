import { execFileSync } from "node:child_process";
import path from "node:path";

/** Files staged in git, relative to the scanned folder. */
export function stagedFiles(root: string): string[] {
  const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" }).trim();
  const out = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"], { cwd: root, encoding: "utf8" });
  return out
    .split("\0")
    .filter(Boolean)
    .map((f) => path.relative(root, path.join(top, f)).split(path.sep).join("/"))
    .filter((f) => !f.startsWith(".."));
}
