import path from "node:path";
import { exposedSchemasFor, loadConfig, loadSchemaFromLive, SNAPSHOT_PATH, writeSnapshot } from "@rlsmapper/core";
import { reportDrift } from "./check.js";
import { parsePullOptions } from "./options.js";

export async function runPull(args: string[]): Promise<number> {
  const opts = parsePullOptions(args);
  const url = process.env[opts.envName];
  if (!url) {
    process.stderr.write(`Set ${opts.envName} to a Postgres connection string, ideally for a read-only role.\n`);
    return 2;
  }
  const root = path.resolve(opts.dir);
  const { config } = loadConfig(root);
  const { snapshot, tlsVerified } = await loadSchemaFromLive(url, { caFile: opts.caFile, exposedSchemas: exposedSchemasFor(root, config) });
  if (opts.check) return reportDrift(root, snapshot);
  writeSnapshot(root, snapshot);
  process.stdout.write(
    `Wrote ${SNAPSHOT_PATH}: ${snapshot.tables.length} tables, ${snapshot.policies.length} policies, ${snapshot.functions.length} functions.\n`,
  );
  if (!tlsVerified) {
    process.stdout.write("The connection was encrypted, but the server certificate was not verified. Pass --ca-file to verify it.\n");
  }
  return 0;
}
