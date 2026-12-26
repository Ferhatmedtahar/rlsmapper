import { describe, expect, it } from "vitest";
import { parseScanOptions } from "./options.js";

describe("parseScanOptions", () => {
  it("uses safe defaults", () => {
    const o = parseScanOptions([]);
    expect(o).toMatchObject({ dir: ".", format: "terminal", failOn: "high", schema: "auto", staged: false });
  });
  it("reads every flag", () => {
    const o = parseScanOptions(["app", "--format", "json", "--fail-on", "critical", "--staged", "--sarif", "out.sarif"]);
    expect(o).toMatchObject({ dir: "app", format: "json", failOn: "critical", staged: true, files: { sarif: "out.sarif" } });
  });
  it("rejects unknown values", () => {
    expect(() => parseScanOptions(["--fail-on", "low"])).toThrow(/--fail-on/);
  });
});
