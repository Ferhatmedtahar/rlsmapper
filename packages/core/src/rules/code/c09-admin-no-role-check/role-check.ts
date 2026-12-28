import { Node, SyntaxKind } from "ts-morph";
import { calleeFunction, type FunctionLike } from "../../../endpoints/ast.js";

const ROLE_WORDS = /\b(roles?|is_?admin|has_?role|app_metadata|permissions?)\b/i;
const MAX_DEPTH = 4;

/** True when the function, or a project helper it calls, looks at a role. */
export function checksRole(fn: FunctionLike, roles: string[], roleGuards: string[], depth = 0, seen = new Set<FunctionLike>()): boolean {
  if (depth > MAX_DEPTH || seen.has(fn)) return false;
  seen.add(fn);
  const text = fn.getText();
  if (ROLE_WORDS.test(text)) return true;
  const literals = fn.getDescendantsOfKind(SyntaxKind.StringLiteral).map((s) => s.getLiteralText().toLowerCase());
  if (roles.some((r) => literals.includes(r.toLowerCase()))) return true;
  for (const call of fn.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    const name = call.getExpression().getText();
    if (roleGuards.some((g) => name === g || name.endsWith(`.${g}`))) return true;
    const callee = calleeFunction(call);
    if (callee && !Node.isSourceFile(callee) && checksRole(callee, roles, roleGuards, depth + 1, seen)) return true;
  }
  return false;
}

/** True when a path segment names an admin area: admin, (admin), admin-panel, _admin. */
export function isAdminPath(file: string, paths: string[]): boolean {
  const names = paths.map((p) => p.toLowerCase());
  return file
    .toLowerCase()
    .split("/")
    .some((seg) => {
      const bare = seg.replace(/^[(_]+|[)]+$/g, "").replace(/\.[a-z]+$/, "");
      return names.some((n) => bare === n || bare.startsWith(`${n}-`) || bare.startsWith(`${n}_`));
    });
}
