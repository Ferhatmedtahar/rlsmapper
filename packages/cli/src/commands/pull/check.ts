import { compareSnapshots, readSnapshot, SNAPSHOT_PATH, type DriftItem } from "@rlsmapper/core";
import type { SchemaSnapshotLike } from "./types.js";

export function reportDrift(root: string, live: SchemaSnapshotLike): number {
  const committed = readSnapshot(root);
  if (!committed) {
    process.stderr.write(`No ${SNAPSHOT_PATH} to compare with. Run rlsmapper pull first and commit the file.\n`);
    return 2;
  }
  const drift: DriftItem[] = compareSnapshots(committed, live);
  if (!drift.length) {
    process.stdout.write(`The live schema matches ${SNAPSHOT_PATH}.\n`);
    return 0;
  }
  process.stdout.write(`The live schema differs from ${SNAPSHOT_PATH} in ${drift.length} places:\n`);
  for (const d of drift) process.stdout.write(`  ${d.detail}: ${d.object}\n`);
  process.stdout.write("Someone changed the database outside migrations. Run rlsmapper pull, review the change, and commit the new snapshot.\n");
  return 1;
}
