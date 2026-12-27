import type { Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { endpointRows } from "../shared/endpoint-rows.js";
import { scoreFindings } from "../shared/score.js";
import { summarize } from "../shared/summary.js";

export const JSON_REPORT_VERSION = 1;

export function renderJson(result: ScanResult, failOn: Severity): string {
  return JSON.stringify(
    {
      version: JSON_REPORT_VERSION,
      tool: "rlsmapper",
      schema: result.schema,
      endpoints: endpointRows(result.endpoints),
      score: scoreFindings(result.findings, failOn),
      summary: summarize(result.findings, failOn),
      findings: result.findings,
      warnings: result.warnings,
    },
    null,
    2,
  );
}
