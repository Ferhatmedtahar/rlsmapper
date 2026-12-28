import { describe, expect, it } from "vitest";
import { makeFinding, type Severity } from "../../findings/finding.js";
import { scoreFindings } from "./score.js";

function finding(rule: string, severity: Severity, i = 0, confidence: "high" | "medium" = "high") {
  return makeFinding({
    rule,
    title: "t",
    severity,
    confidence,
    message: "m",
    fix: "f",
    location: { file: `app/api/r${i}/route.ts`, line: 1 },
    endpoint: `GET app/api/r${i}/route.ts`,
    object: "public.notes",
  });
}

describe("scoreFindings", () => {
  it("gives 100 when nothing is wrong", () => {
    expect(scoreFindings([], "high")).toEqual({ total: 100, label: "Great", areas: { database: 100, endpoints: 100, secrets: 100 } });
  });
  it("puts each finding in its area", () => {
    const score = scoreFindings([finding("C02", "high")], "high");
    expect(score.areas.endpoints).toBeLessThan(100);
    expect(score.areas.database).toBe(100);
    expect(score.areas.secrets).toBe(100);
  });
  it("costs more for more endpoints, but not linearly", () => {
    const one = scoreFindings([finding("C02", "high")], "high").areas.endpoints;
    const many = scoreFindings(Array.from({ length: 16 }, (_, i) => finding("C02", "high", i)), "high").areas.endpoints;
    expect(many).toBeLessThan(one);
    expect(many).toBeGreaterThan(50);
  });
  it("never rates a critical finding above 49", () => {
    expect(scoreFindings([finding("C06", "critical")], "high").total).toBeLessThanOrEqual(49);
  });
  it("never rates a project with something to fix as Good", () => {
    expect(scoreFindings([finding("C02", "high")], "high").total).toBeLessThanOrEqual(74);
  });
  it("counts worth-a-look findings lightly", () => {
    expect(scoreFindings([finding("C05", "medium", 0, "medium")], "high").total).toBeGreaterThanOrEqual(90);
  });
});
