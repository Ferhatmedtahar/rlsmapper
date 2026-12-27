import type { Score } from "../shared/score.js";
import type { Paint } from "./colors.js";

interface Paints {
  bold: Paint;
  dim: Paint;
  red: Paint;
  yellow: Paint;
  green: Paint;
}

const AREAS = [
  ["database", "Database"],
  ["endpoints", "Endpoints"],
  ["secrets", "Secret key"],
] as const;

function tone(p: Paints, score: number): Paint {
  if (score >= 90) return p.green;
  if (score >= 50) return p.yellow;
  return p.red;
}

function bar(p: Paints, score: number, width: number): string {
  const full = Math.round((score / 100) * width);
  return tone(p, score)("█".repeat(full)) + p.dim("░".repeat(width - full));
}

export function scoreLines(score: Score, p: Paints): string[] {
  const color = tone(p, score.total);
  const out = [
    `  ${color(p.bold(String(score.total)))} ${p.dim("/ 100")}  ${color(score.label)}`,
    `  ${bar(p, score.total, 40)}`,
    "",
  ];
  for (const [key, name] of AREAS) {
    const value = score.areas[key];
    out.push(`  ${name.padEnd(12)}${tone(p, value)(String(value).padStart(3))}  ${bar(p, value, 20)}`);
  }
  return [...out, ""];
}
