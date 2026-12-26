import { describe, expect, it } from "vitest";
import { SNAPSHOT_VERSION, type SchemaSnapshot } from "../model.js";
import { compareSnapshots } from "./compare.js";

const base: SchemaSnapshot = {
  version: SNAPSHOT_VERSION,
  source: "live",
  createdAt: "2026-12-01T00:00:00Z",
  exposedSchemas: ["public"],
  tables: [{ schema: "public", name: "notes", rlsEnabled: true, rlsForced: false, anonPrivileges: [], authenticatedPrivileges: ["SELECT"], columns: [] }],
  views: [],
  functions: [],
  policies: [],
  warnings: [],
};

describe("compareSnapshots", () => {
  it("finds nothing when only the time differs", () => {
    expect(compareSnapshots(base, { ...base, createdAt: "2026-12-26T00:00:00Z" })).toEqual([]);
  });
  it("reports RLS turned off and a new table", () => {
    const live: SchemaSnapshot = {
      ...base,
      tables: [{ ...base.tables[0]!, rlsEnabled: false }, { ...base.tables[0]!, name: "secrets" }],
    };
    expect(compareSnapshots(base, live).map((d) => `${d.kind} ${d.object}`)).toEqual(["changed public.notes", "added public.secrets"]);
  });
});
