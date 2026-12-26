import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { hookAdvice } from "./hooks.js";
import { NIGHTLY_WORKFLOW, NIGHTLY_WORKFLOW_PATH, PR_WORKFLOW, PR_WORKFLOW_PATH } from "./templates.js";

function writeIfMissing(root: string, rel: string, content: string, force: boolean): string {
  const file = path.join(root, rel);
  if (existsSync(file) && !force) return `kept    ${rel} (already there; --force replaces it)`;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content, "utf8");
  return `wrote   ${rel}`;
}

export function runInit(args: string[]): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { nightly: { type: "boolean", default: false }, force: { type: "boolean", default: false } },
  });
  const root = path.resolve(positionals[0] ?? ".");
  const lines = [writeIfMissing(root, PR_WORKFLOW_PATH, PR_WORKFLOW, values.force ?? false)];
  if (values.nightly) {
    lines.push(writeIfMissing(root, NIGHTLY_WORKFLOW_PATH, NIGHTLY_WORKFLOW, values.force ?? false));
    lines.push("The nightly check needs a repository secret RLSMAPPER_DATABASE_URL for a read-only database role.");
  }
  lines.push("", hookAdvice(root));
  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}
