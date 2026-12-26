import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SNAPSHOT_VERSION, type SchemaSnapshot } from "../model.js";
import { readSnapshot, SNAPSHOT_PATH, snapshotAgeDays, writeSnapshot } from "./store.js";

const roots: string[] = [];
const tempRoot = () => {
  const r = mkdtempSync(path.join(tmpdir(), "rlsmapper-snap-"));
  roots.push(r);
  return r;
};
afterEach(() => roots.splice(0).forEach((r) => rmSync(r, { recursive: true, force: true })));

const snapshot: SchemaSnapshot = {
  version: SNAPSHOT_VERSION,
  source: "live",
  createdAt: "2026-12-01T00:00:00.000Z",
  exposedSchemas: ["public"],
  tables: [],
  views: [],
  functions: [],
  policies: [],
  warnings: [],
};

describe("snapshot store", () => {
  it("round-trips a snapshot", () => {
    const root = tempRoot();
    writeSnapshot(root, snapshot);
    expect(readSnapshot(root)).toEqual(snapshot);
  });
  it("rejects a file that isn't a snapshot", () => {
    const root = tempRoot();
    mkdirSync(path.join(root, ".rlsmapper"));
    writeFileSync(path.join(root, SNAPSHOT_PATH), JSON.stringify({ version: 99 }));
    expect(() => readSnapshot(root)).toThrow(/not a schema snapshot/);
  });
  it("measures age in days", () => {
    expect(snapshotAgeDays(snapshot, new Date("2026-12-11T00:00:00.000Z"))).toBe(10);
  });
});
