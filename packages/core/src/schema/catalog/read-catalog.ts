import { SYSTEM_SCHEMAS } from "./system-schemas.js";
import { SNAPSHOT_VERSION, type FunctionInfo, type PolicyCommand, type PolicyInfo, type SchemaSnapshot, type TableInfo, type ViewInfo } from "../model.js";

/** Anything that can run a read-only SQL query and return rows: PGlite or node-postgres. */
export interface Queryable {
  query<T = Record<string, unknown>>(sql: string): Promise<{ rows: T[] }>;
}

const sysList = SYSTEM_SCHEMAS.map((s) => `'${s}'`).join(", ");

/**
 * Every query here only reads catalogs. Function bodies are inspected inside
 * the database (prosrc ~* ...) so the body text never leaves it.
 */
export async function readCatalog(
  db: Queryable,
  opts: { source: SchemaSnapshot["source"]; exposedSchemas: string[]; warnings?: string[] },
): Promise<SchemaSnapshot> {
  const roleRows = await db.query<{ rolname: string }>(
    `select rolname from pg_roles where rolname in ('anon', 'authenticated')`,
  );
  const roles = new Set(roleRows.rows.map((r) => r.rolname));
  const tablePriv = (role: string, priv: string) =>
    roles.has(role) ? `has_table_privilege('${role}', c.oid, '${priv}')` : "false";
  const funcPriv = (role: string) =>
    roles.has(role) ? `has_function_privilege('${role}', p.oid, 'EXECUTE')` : "false";
  const colPriv = roles.has("authenticated")
    ? `has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')`
    : "false";
  const privArray = (role: string) =>
    `array_remove(array[${["SELECT", "INSERT", "UPDATE", "DELETE"]
      .map((p) => `case when ${tablePriv(role, p)} then '${p}' end`)
      .join(", ")}], null)::text[]`;

  const tables = await db.query<{
    oid: string;
    schema: string;
    name: string;
    rls_enabled: boolean;
    rls_forced: boolean;
    anon_privs: string[];
    auth_privs: string[];
  }>(`
    select c.oid::text as oid, n.nspname as schema, c.relname as name,
           c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
           ${privArray("anon")} as anon_privs,
           ${privArray("authenticated")} as auth_privs
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p')
      and n.nspname not in (${sysList})
      and n.nspname not like 'pg_temp%'
      and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e')
    order by 2, 3`);

  const columns = await db.query<{
    oid: string;
    name: string;
    type: string;
    can_update: boolean;
    not_null: boolean;
    has_default: boolean;
    primary_key: boolean;
    references: string | null;
  }>(`
    select a.attrelid::text as oid, a.attname as name,
           format_type(a.atttypid, a.atttypmod) as type,
           ${colPriv} as can_update,
           a.attnotnull as not_null,
           (a.atthasdef or a.attidentity <> '' or a.attgenerated <> '') as has_default,
           exists (select 1 from pg_constraint k where k.conrelid = a.attrelid and k.contype = 'p' and a.attnum = any(k.conkey)) as primary_key,
           (select fn.nspname || '.' || fc.relname
              from pg_constraint k
              join pg_class fc on fc.oid = k.confrelid
              join pg_namespace fn on fn.oid = fc.relnamespace
             where k.conrelid = a.attrelid and k.contype = 'f' and k.conkey = array[a.attnum]
             limit 1) as "references"
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    where a.attnum > 0 and not a.attisdropped
      and c.relkind in ('r', 'p')
      and n.nspname not in (${sysList})
    order by a.attrelid, a.attnum`);

  const colsByOid = new Map<string, TableInfo["columns"]>();
  for (const c of columns.rows) {
    const list = colsByOid.get(c.oid) ?? [];
    list.push({
      name: c.name,
      type: c.type,
      authenticatedCanUpdate: Boolean(c.can_update),
      notNull: Boolean(c.not_null),
      hasDefault: Boolean(c.has_default),
      primaryKey: Boolean(c.primary_key),
      ...(c.references ? { references: c.references } : {}),
    });
    colsByOid.set(c.oid, list);
  }

  const views = await db.query<{
    schema: string;
    name: string;
    security_invoker: boolean;
    anon_select: boolean;
    auth_select: boolean;
  }>(`
    select n.nspname as schema, c.relname as name,
           coalesce(array_to_string(c.reloptions, ','), '') ~* 'security_invoker=(true|on|1|yes)' as security_invoker,
           ${tablePriv("anon", "SELECT")} as anon_select,
           ${tablePriv("authenticated", "SELECT")} as auth_select
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('v', 'm')
      and n.nspname not in (${sysList})
      and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e')
    order by 1, 2`);

  const functions = await db.query<{
    schema: string;
    name: string;
    args: string;
    security_definer: boolean;
    search_path: string | null;
    returns_trigger: boolean;
    anon_exec: boolean;
    auth_exec: boolean;
    reads_caller: boolean;
  }>(`
    select n.nspname as schema, p.proname as name,
           pg_get_function_identity_arguments(p.oid) as args,
           p.prosecdef as security_definer,
           (select substring(cfg from 'search_path=(.*)')
              from unnest(coalesce(p.proconfig, '{}'::text[])) as cfg
             where cfg like 'search_path=%' limit 1) as search_path,
           p.prorettype = 'trigger'::regtype as returns_trigger,
           ${funcPriv("anon")} as anon_exec,
           ${funcPriv("authenticated")} as auth_exec,
           coalesce(p.prosrc, '') ~* '(auth\\.(uid|jwt|role)[[:space:]]*\\(|request\\.jwt)' as reads_caller
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where p.prokind = 'f'
      and n.nspname not in (${sysList})
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
    order by 1, 2, 3`);

  const policies = await db.query<{
    schema: string;
    table: string;
    name: string;
    permissive: string;
    roles: string[];
    cmd: string;
    qual: string | null;
    with_check: string | null;
  }>(`
    select schemaname as schema, tablename as "table", policyname as name,
           permissive, roles::text[] as roles, cmd, qual, with_check
    from pg_policies
    where schemaname not in ('pg_catalog', 'information_schema')
    order by 1, 2, 3`);

  const tableInfos: TableInfo[] = tables.rows.map((t) => ({
    schema: t.schema,
    name: t.name,
    rlsEnabled: Boolean(t.rls_enabled),
    rlsForced: Boolean(t.rls_forced),
    anonPrivileges: t.anon_privs ?? [],
    authenticatedPrivileges: t.auth_privs ?? [],
    columns: colsByOid.get(t.oid) ?? [],
  }));

  const viewInfos: ViewInfo[] = views.rows.map((v) => ({
    schema: v.schema,
    name: v.name,
    securityInvoker: Boolean(v.security_invoker),
    anonCanSelect: Boolean(v.anon_select),
    authenticatedCanSelect: Boolean(v.auth_select),
  }));

  const functionInfos: FunctionInfo[] = functions.rows.map((f) => ({
    schema: f.schema,
    name: f.name,
    args: f.args,
    securityDefiner: Boolean(f.security_definer),
    searchPath: f.search_path,
    returnsTrigger: Boolean(f.returns_trigger),
    anonCanExecute: Boolean(f.anon_exec),
    authenticatedCanExecute: Boolean(f.auth_exec),
    bodyReadsCaller: Boolean(f.reads_caller),
  }));

  const policyInfos: PolicyInfo[] = policies.rows.map((p) => ({
    schema: p.schema,
    table: p.table,
    name: p.name,
    permissive: p.permissive === "PERMISSIVE",
    roles: p.roles ?? ["public"],
    command: (p.cmd === "*" ? "ALL" : p.cmd) as PolicyCommand,
    using: p.qual,
    withCheck: p.with_check,
  }));

  return {
    version: SNAPSHOT_VERSION,
    source: opts.source,
    createdAt: new Date().toISOString(),
    exposedSchemas: opts.exposedSchemas,
    tables: tableInfos,
    views: viewInfos,
    functions: functionInfos,
    policies: policyInfos,
    warnings: opts.warnings ?? [],
  };
}
