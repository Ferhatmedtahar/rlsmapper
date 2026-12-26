import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Finding } from "../findings/finding.js";

export const BASELINE_PATH = ".rlsmapper/baseline.json";

export interface BaselineEntry {
  fingerprint: string;
  rule: string;
  file: string;
  object?: string;
}

export interface Baseline {
  version: 1;
  createdAt: string;
  entries: BaselineEntry[];
}

export function writeBaseline(root: string, findings: Finding[]): Baseline {
  const entries = findings
    .filter((f) => f.severity !== "info" && !f.suppressed)
    .map((f) => ({ fingerprint: f.fingerprint, rule: f.rule, file: f.location?.file ?? "", ...(f.object ? { object: f.object } : {}) }));
  const baseline: Baseline = { version: 1, createdAt: new Date().toISOString(), entries };
  const file = path.join(root, BASELINE_PATH);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  return baseline;
}

export function readBaseline(root: string): Baseline | null {
  const file = path.join(root, BASELINE_PATH);
  if (!existsSync(file)) return null;
  const data = JSON.parse(readFileSync(file, "utf8")) as Partial<Baseline>;
  if (data.version !== 1 || !Array.isArray(data.entries)) {
    throw new Error(`${BASELINE_PATH} is not a baseline this version understands. Run rlsmapper baseline again.`);
  }
  return data as Baseline;
}
