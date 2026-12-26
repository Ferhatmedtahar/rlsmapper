import { readdirSync, realpathSync } from "node:fs";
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
]);

/**
 * Lists files under root, never following symlinks and never leaving root.
 * Returns paths relative to root, with forward slashes.
 */
export function walkFiles(root: string, accept: (rel: string) => boolean): string[] {
  const realRoot = realpathSync(root);
  const out: string[] = [];
  const stack: string[] = [""];
  while (stack.length) {
    const rel = stack.pop()!;
    const abs = path.join(realRoot, rel);
    let entries: import("node:fs").Dirent[];
    try {
      entries = readdirSync(abs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!IGNORED_DIRS.has(e.name)) stack.push(childRel);
      } else if (e.isFile() && accept(childRel)) {
        out.push(childRel);
      }
    }
  }
  return out.sort();
}
