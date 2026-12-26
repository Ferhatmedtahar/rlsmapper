import type { Finding } from "../findings/finding.js";
import type { Baseline } from "./store.js";

/** Marks findings already in the baseline, so only new ones block. */
export function applyBaseline(findings: Finding[], baseline: Baseline | null): Finding[] {
  if (!baseline) return findings;
  const known = new Set(baseline.entries.map((e) => e.fingerprint));
  return findings.map((f) => (known.has(f.fingerprint) ? { ...f, baselined: true } : f));
}
