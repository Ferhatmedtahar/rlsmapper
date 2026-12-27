import { describe, expect, it } from "vitest";
import { summarizeReplayWarnings } from "./summarize-warnings.js";

describe("summarizeReplayWarnings", () => {
  it("turns hundreds of missing-table errors into one line", () => {
    const warnings = Array.from({ length: 230 }, (_, i) => `m.sql statement ${i}: relation "public.t${i}" does not exist`);
    const lines = summarizeReplayWarnings([...warnings, "m.sql statement 999: syntax error"]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^230 migration statements change tables/);
    expect(lines[0]).toMatch(/rlsmapper pull/);
    expect(lines[1]).toMatch(/^1 other migration statement/);
  });
  it("says nothing when the replay was clean", () => {
    expect(summarizeReplayWarnings([])).toEqual([]);
  });
});
