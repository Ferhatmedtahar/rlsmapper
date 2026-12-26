import { SEVERITY_ORDER, type Finding, type Severity } from "../../findings/finding.js";
import { isBlocking } from "../../findings/gate.js";

export interface Summary {
  counts: Partial<Record<Severity, number>>;
  blocking: number;
  suppressed: number;
  baselined: number;
}

export function summarize(findings: Finding[], failOn: Severity): Summary {
  const counts: Partial<Record<Severity, number>> = {};
  for (const f of findings) if (!f.suppressed && !f.baselined) counts[f.severity] = (counts[f.severity] ?? 0) + 1;
  return {
    counts,
    blocking: findings.filter((f) => isBlocking(f, failOn)).length,
    suppressed: findings.filter((f) => f.suppressed).length,
    baselined: findings.filter((f) => f.baselined && !f.suppressed).length,
  };
}

export function countsText(summary: Summary): string {
  const parts = (Object.keys(SEVERITY_ORDER) as Severity[])
    .reverse()
    .filter((s) => summary.counts[s])
    .map((s) => `${summary.counts[s]} ${s}`);
  return parts.length ? parts.join(", ") : "no findings";
}
