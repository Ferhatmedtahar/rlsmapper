#!/usr/bin/env node
import { runBaseline } from "./commands/baseline/command.js";
import { runInit } from "./commands/init/command.js";
import { runTest } from "./commands/test/command.js";
import { runHelp } from "./commands/help/command.js";
import { runPull } from "./commands/pull/command.js";
import { runScan } from "./commands/scan/command.js";
import { VERSION } from "./version.js";

const COMMANDS: Record<string, (args: string[]) => number | Promise<number>> = {
  scan: runScan,
  pull: runPull,
  baseline: runBaseline,
  init: runInit,
  test: runTest,
  help: runHelp,
};

async function main(argv: string[]): Promise<number> {
  const [name = "help", ...rest] = argv;
  if (name === "--version" || name === "-v") {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  const command = COMMANDS[name === "--help" || name === "-h" ? "help" : name];
  if (!command) {
    process.stderr.write(`Unknown command "${name}". Run rlsmapper help.\n`);
    return 2;
  }
  return command(rest);
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`rlsmapper: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  },
);
