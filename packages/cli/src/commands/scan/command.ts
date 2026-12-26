import path from "node:path";
import { isBlocking, scan } from "@rlsmapper/core";
import { parseScanOptions } from "./options.js";
import { writeOutputs } from "./output.js";
import { stagedFiles } from "./staged.js";

const MIGRATION = /(^|\/)supabase\/(migrations|schemas)\/.+\.sql$/;

export async function runScan(args: string[]): Promise<number> {
  const opts = parseScanOptions(args);
  const root = path.resolve(opts.dir);
  const staged = opts.staged ? stagedFiles(root) : undefined;
  if (staged && staged.length === 0) return 0;
  const result = await scan(root, {
    schema: opts.schema,
    useBaseline: opts.useBaseline,
    cacheSchema: opts.staged,
    ...(staged ? { onlyFiles: staged, includeDatabase: staged.some((f) => MIGRATION.test(f)) } : {}),
  });
  writeOutputs(result, opts);
  return result.findings.some((f) => isBlocking(f, opts.failOn)) ? 1 : 0;
}
