import type { Finding, Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";

const LEVEL: Record<Severity, "error" | "warning" | "note"> = {
  critical: "error",
  high: "error",
  medium: "warning",
  low: "note",
  info: "note",
};

function result(f: Finding) {
  return {
    ruleId: f.rule,
    level: LEVEL[f.severity],
    message: { text: `${f.message} Fix: ${f.fix}` },
    partialFingerprints: { rlsmapper: f.fingerprint },
    locations: f.location
      ? [{ physicalLocation: { artifactLocation: { uri: f.location.file }, ...(f.location.line ? { region: { startLine: f.location.line } } : {}) } }]
      : [],
    ...(f.suppressed ? { suppressions: [{ kind: "inSource", justification: f.suppressed.reason }] } : {}),
  };
}

export function renderSarif(scanResult: ScanResult, version: string): string {
  const findings = scanResult.findings.filter((f) => f.severity !== "info" && !f.baselined);
  const rules = [...new Map(findings.map((f) => [f.rule, f])).values()].map((f) => ({
    id: f.rule,
    name: f.title,
    shortDescription: { text: f.title },
  }));
  return JSON.stringify(
    {
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      version: "2.1.0",
      runs: [{ tool: { driver: { name: "rlsmapper", version, rules } }, results: findings.map(result) }],
    },
    null,
    2,
  );
}
