import pg from "pg";
import { readCatalog } from "../catalog/read-catalog.js";
import { buildClientConfig, LiveDbError, type LiveOptions } from "./connection.js";
import { redact } from "./redact.js";
import type { SchemaSnapshot } from "../model.js";

/** Reads pgrst.db_schemas from the authenticator role, which is how Supabase stores exposed schemas. */
async function readExposedSchemas(client: pg.Client): Promise<string[] | null> {
  const res = await client.query<{ cfg: string | null }>(
    `select unnest(rolconfig) as cfg from pg_roles where rolname = 'authenticator'`,
  );
  for (const row of res.rows) {
    const m = /^pgrst\.db_schemas=(.*)$/.exec(row.cfg ?? "");
    if (m?.[1]) {
      return m[1]
        .split(",")
        .map((s) => s.trim().replace(/^"|"$/g, ""))
        .filter(Boolean);
    }
  }
  return null;
}

/**
 * Reads the live schema inside a READ ONLY transaction that is always rolled
 * back. It only reads system catalogs; it never reads table rows.
 */
export async function loadSchemaFromLive(
  connectionString: string,
  opts: LiveOptions = {},
): Promise<{ snapshot: SchemaSnapshot; tlsVerified: boolean }> {
  const { config, tlsVerified } = buildClientConfig(connectionString, opts);
  const client = new pg.Client(config);
  try {
    await client.connect();
    await client.query("begin transaction read only");
    const fromDb = await readExposedSchemas(client).catch(() => null);
    const exposedSchemas = fromDb ?? opts.exposedSchemas ?? ["public", "graphql_public"];
    const snapshot = await readCatalog(client, { source: "live", exposedSchemas });
    await client.query("rollback");
    return { snapshot, tlsVerified };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new LiveDbError(`Could not read the database schema: ${redact(msg, connectionString)}`);
  } finally {
    await client.end().catch(() => undefined);
  }
}
