import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { HOOK_LINE } from "./templates.js";

/** Tells the user how to add the hook for the tool their repo already uses; never edits their hook config. */
export function hookAdvice(root: string): string {
  const has = (f: string) => existsSync(path.join(root, f));
  const pkg = has("package.json") ? readFileSync(path.join(root, "package.json"), "utf8") : "";
  if (has("lefthook.yml") || pkg.includes('"lefthook"')) {
    return `Add to lefthook.yml:\n  pre-commit:\n    commands:\n      rlsmapper:\n        run: ${HOOK_LINE}`;
  }
  if (has(".husky") || pkg.includes('"husky"')) return `Add this line to .husky/pre-commit:\n  ${HOOK_LINE}`;
  if (has(".pre-commit-config.yaml")) {
    return "Add to .pre-commit-config.yaml:\n  - repo: https://github.com/Ferhatmedtahar/rlsmapper\n    rev: main\n    hooks:\n      - id: rlsmapper";
  }
  return `For a pre-commit hook, run this in your hook tool of choice:\n  ${HOOK_LINE}`;
}
