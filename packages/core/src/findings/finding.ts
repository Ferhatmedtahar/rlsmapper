import { createHash } from "node:crypto";

export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type Confidence = "low" | "medium" | "high";

export const SEVERITY_ORDER: Record<Severity, number> = {
  info: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export interface Location {
  /** Path relative to the scanned project root, always with forward slashes. */
  file: string;
  line?: number;
}

export interface Finding {
  rule: string;
  title: string;
  severity: Severity;
  confidence: Confidence;
  /** One-line reason, in plain words. Never contains secret values. */
  message: string;
  /** How to fix it. */
  fix: string;
  location?: Location;
  /** Endpoint label, e.g. "POST app/api/notes/[id]/route.ts". */
  endpoint?: string;
  /** Function or export name the finding is in. */
  symbol?: string;
  /** "schema.table", "schema.function" or a bucket name. */
  object?: string;
  /** Stable id used for baselines: rule + file + symbol + object, never the line. */
  fingerprint: string;
  suppressed?: { reason: string };
  /** Present in .rlsmapper/baseline.json, so it is known and doesn't block. */
  baselined?: boolean;
}

export type FindingInput = Omit<Finding, "fingerprint">;

export function fingerprintOf(f: FindingInput): string {
  const key = [f.rule, f.location?.file ?? "", f.symbol ?? "", f.object ?? "", f.endpoint ?? ""].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

export function makeFinding(f: FindingInput): Finding {
  return { ...f, fingerprint: fingerprintOf(f) };
}
