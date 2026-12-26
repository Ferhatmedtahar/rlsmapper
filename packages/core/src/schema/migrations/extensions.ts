import { citext } from "@electric-sql/pglite/contrib/citext";
import { hstore } from "@electric-sql/pglite/contrib/hstore";
import { moddatetime } from "@electric-sql/pglite/contrib/moddatetime";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";
import { vector } from "@electric-sql/pglite-pgvector";

/** Extensions PGlite can load, so migrations that use them replay for real. */
export const PGLITE_EXTENSIONS = { citext, hstore, moddatetime, pg_trgm, pgcrypto, uuid_ossp, vector };

/** Names as written in `create extension`, mapped to whether PGlite has them. */
export const SUPPORTED_EXTENSIONS = new Set(["citext", "hstore", "moddatetime", "pg_trgm", "pgcrypto", "uuid-ossp", "vector"]);

export function extensionName(statement: string): string | undefined {
  return /^create\s+extension\s+(?:if\s+not\s+exists\s+)?"?([\w-]+)"?/i.exec(statement)?.[1]?.toLowerCase();
}
