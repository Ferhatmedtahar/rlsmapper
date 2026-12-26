import { HELP } from "./text.js";

export function runHelp(): number {
  process.stdout.write(HELP);
  return 0;
}
