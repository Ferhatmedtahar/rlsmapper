import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { SUPABASE_BOOTSTRAP_SQL } from "../src/schema/migrations/bootstrap.js";
import { PGLITE_EXTENSIONS } from "../src/schema/migrations/extensions.js";

/**
 * A tiny stand-in for a local Supabase: the auth admin and token endpoints and
 * the PostgREST calls the two-user test makes, backed by PGlite so that real
 * RLS policies decide what each caller sees.
 */
export interface FakeSupabase {
  url: string;
  keys: { publishable: string; secret: string };
  close: () => Promise<void>;
}

const IDENT = /^[a-z_][a-z0-9_]*$/;
const ident = (s: string) => {
  if (!IDENT.test(s)) throw new Error(`bad identifier ${s}`);
  return `"${s}"`;
};

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function filters(params: URLSearchParams, values: unknown[]): string {
  const parts: string[] = [];
  for (const [k, v] of params) {
    if (k === "select" || k === "limit" || !v.startsWith("eq.")) continue;
    values.push(v.slice(3));
    parts.push(`${ident(k)}::text = $${values.length}`);
  }
  return parts.length ? ` where ${parts.join(" and ")}` : "";
}

export async function startFakeSupabase(schemaSql: string): Promise<FakeSupabase> {
  const db = new PGlite({ extensions: PGLITE_EXTENSIONS });
  await db.exec(SUPABASE_BOOTSTRAP_SQL);
  await db.exec(schemaSql);
  const keys = { publishable: "fake-publishable", secret: "fake-secret" };

  async function asRole<T>(token: string, sql: string, values: unknown[]): Promise<T[]> {
    const role = token === keys.secret ? "service_role" : token === keys.publishable ? "anon" : "authenticated";
    const sub = token.startsWith("user:") ? token.slice(5) : "";
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub]);
      await tx.exec(`set local role ${role}`);
      return (await tx.query<T>(sql, values)).rows;
    });
  }

  async function handle(req: IncomingMessage): Promise<[number, unknown]> {
    const url = new URL(req.url ?? "/", "http://fake");
    const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    if (url.pathname === "/auth/v1/admin/users" && req.method === "POST") {
      const b = await body(req);
      const rows = (await db.query<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [b.email])).rows;
      return [200, { id: rows[0]?.id }];
    }
    if (url.pathname.startsWith("/auth/v1/admin/users/") && req.method === "DELETE") {
      await db.query(`delete from auth.users where id::text = $1`, [url.pathname.split("/").pop()]);
      return [200, {}];
    }
    if (url.pathname === "/auth/v1/token") {
      const b = await body(req);
      const rows = (await db.query<{ id: string }>(`select id from auth.users where email = $1`, [b.email])).rows;
      return rows[0] ? [200, { access_token: `user:${rows[0].id}` }] : [400, {}];
    }
    const table = url.pathname.match(/^\/rest\/v1\/([a-z_][a-z0-9_]*)$/)?.[1];
    if (!table) return [404, {}];
    const values: unknown[] = [];
    const target = `public.${ident(table)}`;
    if (req.method === "GET") {
      const limit = url.searchParams.get("limit");
      const sql = `select * from ${target}${filters(url.searchParams, values)}${limit ? ` limit ${Number(limit)}` : ""}`;
      return [200, await asRole(token, sql, values)];
    }
    const b = req.method === "DELETE" ? {} : await body(req);
    if (req.method === "POST") {
      const cols = Object.keys(b);
      cols.forEach((c) => values.push(b[c]));
      const sql = `insert into ${target} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`;
      return [201, await asRole(token, sql, values)];
    }
    if (req.method === "PATCH") {
      const sets = Object.keys(b).map((c) => {
        values.push(b[c]);
        return `${ident(c)} = $${values.length}`;
      });
      return [200, await asRole(token, `update ${target} set ${sets.join(", ")}${filters(url.searchParams, values)} returning *`, values)];
    }
    if (req.method === "DELETE") {
      return [200, await asRole(token, `delete from ${target}${filters(url.searchParams, values)} returning *`, values)];
    }
    return [405, {}];
  }

  const server: Server = createServer((req, res) => {
    handle(req)
      .catch((err: Error): [number, unknown] => [400, { message: err.message }])
      .then(([status, data]) => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(data));
      });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://127.0.0.1:${port}`,
    keys,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}
