import path from "node:path";
import { parseArgs } from "node:util";
import { BASELINE_PATH, scan, writeBaseline } from "@rlsmapper/core";

export async function runBaseline(args: string[]): Promise<number> {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const root = path.resolve(positionals[0] ?? ".");
  const result = await scan(root, { useBaseline: false });
  const baseline = writeBaseline(root, result.findings);
  process.stdout.write(`Wrote ${BASELINE_PATH} with ${baseline.entries.length} findings. From now on only new findings block.\n`);
  return 0;
}
