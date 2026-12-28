import type { Finding } from "../../findings/finding.js";
import type { CodeContext, CodeRule } from "./context.js";
import * as c01 from "./c01-privileged-endpoint/check.js";
import { meta as c01Meta } from "./c01-privileged-endpoint/meta.js";
import * as c02 from "./c02-no-user-check/check.js";
import { meta as c02Meta } from "./c02-no-user-check/meta.js";
import * as c03 from "./c03-no-owner-filter/check.js";
import { meta as c03Meta } from "./c03-no-owner-filter/meta.js";
import * as c04 from "./c04-owner-from-request/check.js";
import { meta as c04Meta } from "./c04-owner-from-request/meta.js";
import * as c05 from "./c05-get-session-check/check.js";
import { meta as c05Meta } from "./c05-get-session-check/meta.js";
import * as c06 from "./c06-secret-key-exposed/check.js";
import { meta as c06Meta } from "./c06-secret-key-exposed/meta.js";
import * as c07 from "./c07-definer-rpc-no-check/check.js";
import { meta as c07Meta } from "./c07-definer-rpc-no-check/meta.js";
import * as c08 from "./c08-edge-function-no-jwt/check.js";
import { meta as c08Meta } from "./c08-edge-function-no-jwt/meta.js";
import * as c09 from "./c09-admin-no-role-check/check.js";
import { meta as c09Meta } from "./c09-admin-no-role-check/meta.js";

export const CODE_RULES: CodeRule[] = [
  { meta: c01Meta, check: c01.check },
  { meta: c02Meta, check: c02.check },
  { meta: c03Meta, check: c03.check },
  { meta: c04Meta, check: c04.check },
  { meta: c05Meta, check: c05.check },
  { meta: c06Meta, check: c06.check },
  { meta: c07Meta, check: c07.check },
  { meta: c08Meta, check: c08.check },
  { meta: c09Meta, check: c09.check },
];

export function runCodeRules(ctx: CodeContext): Finding[] {
  return CODE_RULES.flatMap((rule) => rule.check(ctx));
}
