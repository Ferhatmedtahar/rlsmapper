import type { compareSnapshots } from "@rlsmapper/core";

export type SchemaSnapshotLike = Parameters<typeof compareSnapshots>[1];
