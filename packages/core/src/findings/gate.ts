import { SEVERITY_ORDER, type Finding, type Severity } from "./finding.js";

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort(
    (a, b) =>
      SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] ||
      (a.location?.file ?? "").localeCompare(b.location?.file ?? "") ||
      (a.location?.line ?? 0) - (b.location?.line ?? 0) ||
      a.rule.localeCompare(b.rule),
  );
}

/**
 * The default gate: a finding fails the build only when it is high or critical
 * AND the tool is highly confident about it, and nobody suppressed it.
 */
export function isBlocking(f: Finding, failOn: Severity = "high"): boolean {
  return (
    !f.suppressed &&
    !f.baselined &&
    f.confidence === "high" &&
    SEVERITY_ORDER[f.severity] >= SEVERITY_ORDER[failOn]
  );
}
