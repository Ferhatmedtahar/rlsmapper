import type { Finding, Severity } from "../../findings/finding.js";
import { groupFindings, type Group } from "../terminal/groups.js";

export type Area = "database" | "endpoints" | "secrets";

export interface Score {
  total: number;
  label: "Great" | "Good" | "Needs work" | "Critical";
  areas: Record<Area, number>;
}

const BASE = { critical: 25, high: 12, medium: 4, low: 2, info: 0 } satisfies Record<Severity, number>;

/** Each problem costs points by severity, a little more for every extra place it shows up. */
function penalty(g: Group): number {
  if (g.bucket === "hidden") return 0;
  const base = g.bucket === "look" ? Math.min(BASE[g.severity], BASE.medium) : BASE[g.severity];
  return base * (1 + Math.log2(g.rows.length) / 2);
}

function areaOf(g: Group): Area | null {
  if (g.rule.id === "C06") return "secrets";
  if (g.rule.kind === "code") return "endpoints";
  if (g.rule.kind === "database" || g.rule.kind === "dynamic") return "database";
  return null;
}

const toScore = (points: number) => Math.max(0, Math.round(100 - points));

export function labelFor(total: number): Score["label"] {
  if (total >= 90) return "Great";
  if (total >= 75) return "Good";
  if (total >= 50) return "Needs work";
  return "Critical";
}

export function scoreFindings(findings: Finding[], failOn: Severity): Score {
  const groups = groupFindings(findings, failOn);
  const points: Record<Area, number> = { database: 0, endpoints: 0, secrets: 0 };
  for (const g of groups) {
    const area = areaOf(g);
    if (area) points[area] += penalty(g);
  }
  const areas = { database: toScore(points.database), endpoints: toScore(points.endpoints), secrets: toScore(points.secrets) };
  // Geometric mean, so one bad area pulls the total down hard.
  const mean = Math.round(Math.cbrt((areas.database / 100) * (areas.endpoints / 100) * (areas.secrets / 100)) * 100);
  const toFix = groups.filter((g) => g.bucket === "fix");
  // Anything left to fix keeps the score out of "Good" and "Great"; a critical problem, out of "Needs work".
  const cap = toFix.some((g) => g.severity === "critical") ? 49 : toFix.length ? 74 : 100;
  const total = Math.min(mean, cap);
  return { total, label: labelFor(total), areas };
}
