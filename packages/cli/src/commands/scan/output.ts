import { writeFileSync } from "node:fs";
import { renderJson, renderMarkdown, renderSarif, renderTerminal, type ScanResult } from "@rlsmapper/core";
import { VERSION } from "../../version.js";
import type { Format, ScanCliOptions } from "./options.js";

function render(result: ScanResult, format: Format, opts: ScanCliOptions): string {
  if (format === "json") return renderJson(result, opts.failOn);
  if (format === "markdown") return renderMarkdown(result, opts.failOn);
  if (format === "sarif") return renderSarif(result, VERSION);
  return renderTerminal(result, { color: opts.color, failOn: opts.failOn, all: opts.all, map: opts.map, ...(opts.only ? { only: opts.only } : {}) });
}

export function writeOutputs(result: ScanResult, opts: ScanCliOptions): void {
  process.stdout.write(`${render(result, opts.format, opts)}\n`);
  for (const [format, file] of Object.entries(opts.files) as [Format, string | undefined][]) {
    if (file) writeFileSync(file, `${render(result, format, opts)}\n`, "utf8");
  }
}
