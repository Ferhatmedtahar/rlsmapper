import type { DynamicRule } from "./context.js";
import * as d01 from "./d01-cross-user-read/check.js";
import { meta as d01Meta } from "./d01-cross-user-read/meta.js";
import * as d02 from "./d02-cross-user-write/check.js";
import { meta as d02Meta } from "./d02-cross-user-write/meta.js";
import * as d03 from "./d03-anonymous-read/check.js";
import { meta as d03Meta } from "./d03-anonymous-read/meta.js";

/** In run order: D02 deletes the row, so it goes last. */
export const DYNAMIC_RULES: DynamicRule[] = [
  { meta: d01Meta, check: d01.check },
  { meta: d03Meta, check: d03.check },
  { meta: d02Meta, check: d02.check },
];
