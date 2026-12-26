/**
 * The schema snapshot: everything the database rules need, and nothing else.
 *
 * It deliberately holds no row data, no credentials and no function bodies
 * (a body can contain a hard-coded key), only facts derived from them.
 */
export const SNAPSHOT_VERSION = 1;

export type PolicyCommand = "SELECT" | "INSERT" | "UPDATE" | "DELETE" | "ALL";

export interface PolicyInfo {
  schema: string;
  table: string;
  name: string;
  permissive: boolean;
  /** Role names; "public" means every role, including anon. */
  roles: string[];
  command: PolicyCommand;
  using: string | null;
  withCheck: string | null;
}

export interface ColumnInfo {
  name: string;
  type: string;
  /** Whether the authenticated role can UPDATE this column. */
  authenticatedCanUpdate: boolean;
  notNull?: boolean;
  hasDefault?: boolean;
  primaryKey?: boolean;
  /** "schema.table" this column references, when it is a foreign key. */
  references?: string;
}

export interface TableInfo {
  schema: string;
  name: string;
  rlsEnabled: boolean;
  rlsForced: boolean;
  anonPrivileges: string[];
  authenticatedPrivileges: string[];
  columns: ColumnInfo[];
}

export interface ViewInfo {
  schema: string;
  name: string;
  securityInvoker: boolean;
  anonCanSelect: boolean;
  authenticatedCanSelect: boolean;
}

export interface FunctionInfo {
  schema: string;
  name: string;
  /** Identity arguments, e.g. "uuid, text". */
  args: string;
  securityDefiner: boolean;
  /** search_path set on the function, or null when none is set. */
  searchPath: string | null;
  returnsTrigger: boolean;
  anonCanExecute: boolean;
  authenticatedCanExecute: boolean;
  /** Derived from the body at load time; the body itself is not kept. */
  bodyReadsCaller: boolean;
}

export interface SchemaSnapshot {
  version: number;
  source: "migrations" | "live";
  /** ISO time the snapshot was made. */
  createdAt: string;
  exposedSchemas: string[];
  tables: TableInfo[];
  views: ViewInfo[];
  functions: FunctionInfo[];
  policies: PolicyInfo[];
  /** Statements that could not be replayed, as "file:statement-number: message". */
  warnings: string[];
}
