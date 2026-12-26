import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseToml } from "smol-toml";
import { findSupabaseDir } from "./supabase-dir.js";

export const DEFAULT_EXPOSED_SCHEMAS = ["public", "graphql_public"];

export interface SupabaseProjectConfig {
  exposedSchemas: string[] | null;
  /** Edge functions and their verify_jwt setting from [functions.<name>]. */
  functions: Record<string, { verifyJwt: boolean }>;
}

export function readSupabaseConfig(root: string): SupabaseProjectConfig {
  const dir = findSupabaseDir(root);
  const file = path.join(root, dir ?? "supabase", "config.toml");
  const result: SupabaseProjectConfig = { exposedSchemas: null, functions: {} };
  if (!existsSync(file)) return result;
  let parsed: Record<string, unknown>;
  try {
    parsed = parseToml(readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    return result;
  }
  const api = parsed.api as Record<string, unknown> | undefined;
  if (api && Array.isArray(api.schemas) && api.schemas.every((s) => typeof s === "string")) {
    result.exposedSchemas = api.schemas as string[];
  }
  const fns = parsed.functions as Record<string, unknown> | undefined;
  if (fns && typeof fns === "object") {
    for (const [name, cfg] of Object.entries(fns)) {
      if (cfg && typeof cfg === "object" && "verify_jwt" in cfg) {
        result.functions[name] = { verifyJwt: (cfg as { verify_jwt: unknown }).verify_jwt !== false };
      }
    }
  }
  return result;
}
