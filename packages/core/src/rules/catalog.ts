import type { Severity } from "../findings/finding.js";
import { meta as s01 } from "./database/s01-rls-off/meta.js";
import { meta as s02 } from "./database/s02-open-write-policy/meta.js";
import { meta as s03 } from "./database/s03-null-hole/meta.js";
import { meta as s04 } from "./database/s04-user-metadata/meta.js";
import { meta as s05 } from "./database/s05-policy-no-role/meta.js";
import { meta as s06 } from "./database/s06-definer-no-caller-check/meta.js";
import { meta as s07 } from "./database/s07-definer-search-path/meta.js";
import { meta as s08 } from "./database/s08-view-skips-rls/meta.js";
import { meta as s09 } from "./database/s09-open-storage/meta.js";
import { meta as s10 } from "./database/s10-self-privilege/meta.js";
import { meta as c01 } from "./code/c01-privileged-endpoint/meta.js";
import { meta as c02 } from "./code/c02-no-user-check/meta.js";
import { meta as c03 } from "./code/c03-no-owner-filter/meta.js";
import { meta as c04 } from "./code/c04-owner-from-request/meta.js";
import { meta as c05 } from "./code/c05-get-session-check/meta.js";
import { meta as c06 } from "./code/c06-secret-key-exposed/meta.js";
import { meta as c07 } from "./code/c07-definer-rpc-no-check/meta.js";
import { meta as c08 } from "./code/c08-edge-function-no-jwt/meta.js";
import { meta as c09 } from "./code/c09-admin-no-role-check/meta.js";
import { meta as d01 } from "./dynamic/d01-cross-user-read/meta.js";
import { meta as d02 } from "./dynamic/d02-cross-user-write/meta.js";
import { meta as d03 } from "./dynamic/d03-anonymous-read/meta.js";
import { meta as i01 } from "../suppressions/meta.js";

export interface RuleSummary {
  id: string;
  title: string;
  severity: Severity;
  summary: string;
  name: string;
  headline: [string, string];
  fix: string;
  kind: "database" | "code" | "dynamic" | "meta";
  folder: string;
}

/** Rule descriptions only, with no analysis code, for docs and the website. */
export const RULE_CATALOG: RuleSummary[] = [
  { ...s01, kind: "database", folder: "s01-rls-off" },
  { ...s02, kind: "database", folder: "s02-open-write-policy" },
  { ...s03, kind: "database", folder: "s03-null-hole" },
  { ...s04, kind: "database", folder: "s04-user-metadata" },
  { ...s05, kind: "database", folder: "s05-policy-no-role" },
  { ...s06, kind: "database", folder: "s06-definer-no-caller-check" },
  { ...s07, kind: "database", folder: "s07-definer-search-path" },
  { ...s08, kind: "database", folder: "s08-view-skips-rls" },
  { ...s09, kind: "database", folder: "s09-open-storage" },
  { ...s10, kind: "database", folder: "s10-self-privilege" },
  { ...c01, kind: "code", folder: "c01-privileged-endpoint" },
  { ...c02, kind: "code", folder: "c02-no-user-check" },
  { ...c03, kind: "code", folder: "c03-no-owner-filter" },
  { ...c04, kind: "code", folder: "c04-owner-from-request" },
  { ...c05, kind: "code", folder: "c05-get-session-check" },
  { ...c06, kind: "code", folder: "c06-secret-key-exposed" },
  { ...c07, kind: "code", folder: "c07-definer-rpc-no-check" },
  { ...c08, kind: "code", folder: "c08-edge-function-no-jwt" },
  { ...c09, kind: "code", folder: "c09-admin-no-role-check" },
  { ...d01, kind: "dynamic", folder: "d01-cross-user-read" },
  { ...d02, kind: "dynamic", folder: "d02-cross-user-write" },
  { ...d03, kind: "dynamic", folder: "d03-anonymous-read" },
  { ...i01, headline: [i01.headline[0]!, i01.headline[1]!], kind: "meta", folder: "" },
];

const byIdOrName = new Map(RULE_CATALOG.flatMap((r) => [[r.id, r] as const, [r.name, r] as const]));

/** Looks a rule up by its id (C02) or its plain name (no-user-check). */
export function ruleInfo(idOrName: string): RuleSummary | undefined {
  return byIdOrName.get(idOrName);
}
