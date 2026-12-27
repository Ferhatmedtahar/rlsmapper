import { describe, expect, it } from "vitest";
import { makeFinding } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { endpointName } from "./labels.js";
import { renderTerminal } from "./render.js";

function result(count: number): ScanResult {
  const findings = Array.from({ length: count }, (_, i) =>
    makeFinding({
      rule: "C02",
      title: "t",
      severity: "high",
      confidence: "high",
      message: "m",
      fix: "f",
      location: { file: `app/api/r${i}/route.ts`, line: 5 },
      endpoint: `GET app/api/r${i}/route.ts`,
      object: "public.notes",
    }),
  );
  return { root: "/x/app", findings, endpoints: [], schema: { label: "none", files: 0, warnings: [], replayErrors: [], tables: 0, policies: 0 }, warnings: [], durationMs: 0 };
}

describe("terminal report", () => {
  it("stays short on a big project", () => {
    const out = renderTerminal(result(300), { color: false, failOn: "high" });
    expect(out.split("\n").length).toBeLessThan(30);
    expect(out).toContain("300 endpoints use the secret key without checking who is calling");
    expect(out).toContain("… 295 more (rlsmapper scan --only no-user-check)");
    expect(out).not.toContain("C02");
  });
  it("lists every row with --all", () => {
    expect(renderTerminal(result(30), { color: false, failOn: "high", all: true })).toContain("GET /api/r29");
  });
});

describe("endpointName", () => {
  it("turns file paths into routes", () => {
    expect(endpointName("DELETE app/api/notes/[id]/route.ts")).toBe("DELETE /api/notes/[id]");
    expect(endpointName("GET src/app/(admin)/api/stats/route.ts")).toBe("GET /api/stats");
    expect(endpointName("API pages/api/hello.ts")).toBe("/api/hello");
    expect(endpointName("server action saveNote (app/actions.ts)")).toBe("saveNote() action");
  });
});

describe("score block", () => {
  it("shows the total and each area", () => {
    const out = renderTerminal(result(3), { color: false, failOn: "high" });
    expect(out).toMatch(/\d+ \/ 100 {2}(Great|Good|Needs work|Critical)/);
    expect(out).toContain("Endpoints");
    expect(out).toContain("Secret key");
  });
});
