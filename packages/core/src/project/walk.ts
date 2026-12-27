import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";

export const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  ".vercel",
  ".turbo",
  "dist",
  "build",
  "out",
  "coverage",
  ".rlsmapper",
  ".claude",
  ".cursor",
  ".idea",
  ".vscode",
  ".history",
  ".worktrees",
]);

export interface WalkOptions {
  /** Leave out files git ignores. Off for .env files, which are ignored on purpose but still matter. */
  respectGitignore?: boolean;
}

/** A folder with its own .git is another checkout (a git worktree or a nested repo), not part of this project. */
function isOtherCheckout(abs: string): boolean {
  return existsSync(path.join(abs, ".git"));
}

/** Files git would track: committed ones plus new ones that .gitignore doesn't exclude. Null outside a git repo. */
function gitVisibleFiles(root: string): Set<string> | null {
  try {
    const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
    return new Set(out.split("\0").filter(Boolean));
  } catch {
    return null;
  }
}

/**
 * Lists files under root, never following symlinks, never leaving root, and
 * skipping other checkouts of the code such as git worktrees.
 * Returns paths relative to root, with forward slashes.
 */
export function walkFiles(root: string, accept: (rel: string) => boolean, options: WalkOptions = {}): string[] {
  const realRoot = realpathSync(root);
  const visible = options.respectGitignore === false ? null : gitVisibleFiles(realRoot);
  const out: string[] = [];
  const stack: string[] = [""];
  while (stack.length) {
    const rel = stack.pop()!;
    let entries: import("node:fs").Dirent[];
    try {
      entries = readdirSync(path.join(realRoot, rel), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!IGNORED_DIRS.has(e.name) && !isOtherCheckout(path.join(realRoot, childRel))) stack.push(childRel);
      } else if (e.isFile() && accept(childRel) && (!visible || visible.has(childRel))) {
        out.push(childRel);
      }
    }
  }
  return out.sort();
}
