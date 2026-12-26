import type { FunctionLike } from "./ast.js";

export type EntryKind = "route-handler" | "server-action" | "pages-api" | "edge-function";

export interface EntryPoint {
  kind: EntryKind;
  file: string;
  name: string;
  method?: string;
  fn: FunctionLike;
  /** Edge functions only: verify_jwt from supabase/config.toml. */
  verifyJwt?: boolean;
}

export type GuardKind = "verified" | "unchecked" | "session-only" | "webhook" | "cron-secret" | "none";
export type ValueSource = "session" | "request" | "constant" | "unknown";
export type Operation = "select" | "insert" | "update" | "upsert" | "delete";

export interface DataCall {
  kind: "table" | "rpc" | "storage";
  schema: string;
  /** Table, function or bucket name; null when the name is dynamic. */
  target: string | null;
  operations: Operation[];
  privileged: boolean;
  line: number;
  file: string;
  guard: GuardKind;
  /** Value written to or filtered on the owner column, when one is known. */
  ownerValue?: ValueSource | "missing";
  ownerColumn?: string;
  /** True when the owner column was guessed from its name, not read from the schema. */
  ownerGuessed?: boolean;
}

export interface Endpoint {
  entry: EntryPoint;
  label: string;
  line: number;
  calls: DataCall[];
}
