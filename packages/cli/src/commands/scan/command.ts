import path from "node:path";
import { isBlocking, scan } from "@rlsmapper/core";
import { parseScanOptions } from "./options.js";
import { createSpinner } from "./spinner.js";
import { writeOutputs } from "./output.js";
import { stagedFiles } from "./staged.js";

const MIGRATION = /(^|\/)supabase\/(migrations|schemas)\/.+\.sql$/;

export async function runScan(args: string[]): Promise<number> {
  const opts = parseScanOptions(args);
  const root = path.resolve(opts.dir);
  const staged = opts.staged ? stagedFiles(root) : undefined;
  if (staged && staged.length === 0) return 0;
  const spinner = showSpinner(opts) ? createSpinner(opts.color) : null;
  const result = await scan(root, {
    ...(spinner ? { onProgress: (e) => spinner.update(e) } : {}),
    schema: opts.schema,
    useBaseline: opts.useBaseline,
    cacheSchema: opts.staged,
    ...(staged ? { onlyFiles: staged, includeDatabase: staged.some((f) => MIGRATION.test(f)) } : {}),
  }).finally(() => spinner?.stop());
  writeOutputs(result, opts);
  return result.findings.some((f) => isBlocking(f, opts.failOn)) ? 1 : 0;
}

/** Only for a person at a terminal: not in CI, the hook, or JSON and other machine formats. */
function showSpinner(opts: ReturnType<typeof parseScanOptions>): boolean {
  return opts.format === "terminal" && !opts.staged && !!process.stderr.isTTY && !process.env.CI;
}
