import type { Finding } from "../../findings/finding.js";
import type { DatabaseContext, DatabaseRule } from "./context.js";
import * as s01 from "./s01-rls-off/check.js";
import { meta as s01Meta } from "./s01-rls-off/meta.js";
import * as s02 from "./s02-open-write-policy/check.js";
import { meta as s02Meta } from "./s02-open-write-policy/meta.js";
import * as s03 from "./s03-null-hole/check.js";
import { meta as s03Meta } from "./s03-null-hole/meta.js";
import * as s04 from "./s04-user-metadata/check.js";
import { meta as s04Meta } from "./s04-user-metadata/meta.js";
import * as s05 from "./s05-policy-no-role/check.js";
import { meta as s05Meta } from "./s05-policy-no-role/meta.js";
import * as s06 from "./s06-definer-no-caller-check/check.js";
import { meta as s06Meta } from "./s06-definer-no-caller-check/meta.js";
import * as s07 from "./s07-definer-search-path/check.js";
import { meta as s07Meta } from "./s07-definer-search-path/meta.js";
import * as s08 from "./s08-view-skips-rls/check.js";
import { meta as s08Meta } from "./s08-view-skips-rls/meta.js";
import * as s09 from "./s09-open-storage/check.js";
import { meta as s09Meta } from "./s09-open-storage/meta.js";
import * as s10 from "./s10-self-privilege/check.js";
import { meta as s10Meta } from "./s10-self-privilege/meta.js";

export const DATABASE_RULES: DatabaseRule[] = [
  { meta: s01Meta, check: s01.check },
  { meta: s02Meta, check: s02.check },
  { meta: s03Meta, check: s03.check },
  { meta: s04Meta, check: s04.check },
  { meta: s05Meta, check: s05.check },
  { meta: s06Meta, check: s06.check },
  { meta: s07Meta, check: s07.check },
  { meta: s08Meta, check: s08.check },
  { meta: s09Meta, check: s09.check },
  { meta: s10Meta, check: s10.check },
];

export function runDatabaseRules(ctx: DatabaseContext): Finding[] {
  return DATABASE_RULES.flatMap((rule) => rule.check(ctx));
}
