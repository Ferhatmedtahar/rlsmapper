import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SNAPSHOT_VERSION, type SchemaSnapshot } from "../model.js";

export const SNAPSHOT_PATH = ".rlsmapper/schema.json";
export const SNAPSHOT_MAX_AGE_DAYS = 7;

export function writeSnapshot(root: string, snapshot: SchemaSnapshot): string {
  const file = path.join(root, SNAPSHOT_PATH);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(snapshot, null, 2)}\n`, { encoding: "utf8", mode: 0o644 });
  return file;
}

export function readSnapshot(root: string): SchemaSnapshot | null {
  const file = path.join(root, SNAPSHOT_PATH);
  if (!existsSync(file)) return null;
  const data: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isSnapshot(data)) {
    throw new Error(`${SNAPSHOT_PATH} is not a schema snapshot this version understands. Run rlsmapper pull again.`);
  }
  return data;
}

export function snapshotAgeDays(snapshot: SchemaSnapshot, now = new Date()): number {
  return (now.getTime() - new Date(snapshot.createdAt).getTime()) / 86_400_000;
}

function isSnapshot(d: unknown): d is SchemaSnapshot {
  if (!d || typeof d !== "object") return false;
  const s = d as Record<string, unknown>;
  return (
    s.version === SNAPSHOT_VERSION &&
    (s.source === "live" || s.source === "migrations") &&
    typeof s.createdAt === "string" &&
    Array.isArray(s.exposedSchemas) &&
    Array.isArray(s.tables) &&
    Array.isArray(s.views) &&
    Array.isArray(s.functions) &&
    Array.isArray(s.policies)
  );
}
