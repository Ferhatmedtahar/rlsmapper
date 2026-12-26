import { readFileSync } from "node:fs";
import type pg from "pg";

export interface LiveOptions {
  /** Path to a CA certificate (PEM), e.g. the one from the Supabase dashboard. */
  caFile?: string;
  exposedSchemas?: string[] | null;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const SSL_PARAMS = ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert", "sslpassword", "uselibpqcompat"];

export class LiveDbError extends Error {}

/**
 * Builds a node-postgres config from a connection string, without ever
 * returning or logging the string itself.
 *
 * TLS: required for every host but localhost. The server certificate is
 * verified when a CA file is given; otherwise the link is encrypted but the
 * certificate is not checked, and the caller is told so.
 */
export function buildClientConfig(connectionString: string, opts: LiveOptions = {}) {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new LiveDbError("The database connection string is not a valid URL.");
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new LiveDbError("The database connection string must start with postgres:// or postgresql://.");
  }
  const sslmode = url.searchParams.get("sslmode");
  for (const p of SSL_PARAMS) url.searchParams.delete(p);
  const isLocal = LOCAL_HOSTS.has(url.hostname);

  let ssl: pg.ClientConfig["ssl"];
  let tlsVerified = false;
  if (isLocal && (sslmode === null || sslmode === "disable" || sslmode === "prefer" || sslmode === "allow")) {
    ssl = false;
  } else {
    if (sslmode === "disable") {
      throw new LiveDbError(
        "sslmode=disable is only allowed for a database on localhost. Remove it so the connection is encrypted.",
      );
    }
    if (opts.caFile) {
      ssl = { rejectUnauthorized: true, ca: readFileSync(opts.caFile, "utf8") };
      tlsVerified = true;
    } else {
      ssl = { rejectUnauthorized: false };
    }
  }

  const config: pg.ClientConfig = {
    connectionString: url.toString(),
    ssl,
    application_name: "rlsmapper",
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
    query_timeout: 20_000,
  };
  return { config, tlsVerified, isLocal };
}
