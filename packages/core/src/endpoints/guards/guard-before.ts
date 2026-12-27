import { Node, SyntaxKind } from "ts-morph";
import { calleeFunction, callsIn, enclosingFunction, nameOfCallee, type FunctionLike } from "../ast.js";
import type { GuardKind } from "../model.js";
import { boundNames, isSessionGetterCall, stops } from "./auth-calls.js";
import { refersTo, type HelperRoles } from "./helper-role.js";
import { HEADER_READ, SECRET_COMPARE, WEBHOOK_VERIFIERS } from "./patterns.js";

function checkedBefore(scope: FunctionLike, getter: Node, target: Node): boolean {
  const names = boundNames(getter);
  return scope
    .getDescendantsOfKind(SyntaxKind.IfStatement)
    .filter((i) => enclosingFunction(i) === scope && refersTo(i.getExpression(), names, getter))
    .some((i) => {
      const then = i.getThenStatement();
      const exitsBefore = i.getStart() >= getter.getStart() && i.getEnd() <= target.getStart() && stops(then, true);
      const wraps = then.containsRange(target.getPos(), target.getEnd()) && !i.getExpression().getText().trim().startsWith("!");
      return exitsBefore || wraps;
    });
}

/** The text a condition compares, with each local variable replaced by what it was set to. */
function expandedText(condition: Node): string {
  const parts = [condition.getText()];
  for (const call of condition.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    parts.push(calleeFunction(call)?.getBody()?.getText() ?? "");
  }
  for (const id of condition.getDescendantsOfKind(SyntaxKind.Identifier)) {
    for (const d of id.getSymbol()?.getDeclarations() ?? []) {
      if (Node.isVariableDeclaration(d)) parts.push(d.getInitializer()?.getText() ?? "");
    }
  }
  return parts.join(" ");
}

function secretHeaderCheck(scope: FunctionLike, target: Node): boolean {
  return scope.getDescendantsOfKind(SyntaxKind.IfStatement).some((i) => {
    if (i.getEnd() > target.getStart() || !stops(i.getThenStatement(), true)) return false;
    const text = expandedText(i.getExpression());
    return SECRET_COMPARE.test(text) && HEADER_READ.test(text);
  });
}

/** The strongest check that runs in `scope` before `target`. */
export function guardBefore(scope: FunctionLike, target: Node, roles: HelperRoles): GuardKind {
  const before = callsIn(scope).filter((c) => c.getEnd() <= target.getStart());
  if (before.some((c) => WEBHOOK_VERIFIERS.includes(nameOfCallee(c) ?? ""))) return "webhook";
  if (secretHeaderCheck(scope, target)) return "cron-secret";
  if (before.some((c) => roles.isGuardCall(c))) return "verified";
  const getters = before.filter((c) => roles.isGetterCall(c));
  if (getters.some((g) => checkedBefore(scope, g, target))) return "verified";
  if (getters.length) return "unchecked";
  if (before.some((c) => isSessionGetterCall(c))) return "session-only";
  return "none";
}

export function strongestGuard(a: GuardKind, b: GuardKind): GuardKind {
  const order: GuardKind[] = ["none", "session-only", "unchecked", "cron-secret", "webhook", "verified"];
  return order.indexOf(a) >= order.indexOf(b) ? a : b;
}
