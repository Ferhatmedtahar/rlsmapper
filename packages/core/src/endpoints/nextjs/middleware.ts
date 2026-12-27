import type { SourceFile } from "ts-morph";
import { callsIn } from "../ast.js";
import type { HelperRoles } from "../guards/helper-role.js";

const MIDDLEWARE_FILE = /(^|\/)(src\/)?(middleware|proxy)\.(ts|js)$/;

/**
 * True when middleware.ts (proxy.ts in Next 16) gets the user. It may then
 * protect routes, but its matcher decides which, and middleware alone has been
 * bypassed before, so findings it might cover become "worth a look", not fixes.
 */
export function middlewareChecksUser(files: { sf: SourceFile; file: string }[], roles: HelperRoles): boolean {
  return files
    .filter(({ file }) => MIDDLEWARE_FILE.test(file))
    .some(({ sf }) => callsIn(sf).some((c) => roles.isGetterCall(c) || roles.isGuardCall(c)));
}
