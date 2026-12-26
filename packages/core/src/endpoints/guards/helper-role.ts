import { Node, SyntaxKind } from "ts-morph";
import { calleeFunction, callsIn, enclosingFunction, type FunctionLike } from "../ast.js";
import { boundNames, isUserGetterCall, stops } from "./auth-calls.js";

export type HelperRole = "guard" | "getter" | "none";

export function functionName(fn: FunctionLike): string | undefined {
  if (Node.isFunctionDeclaration(fn) || Node.isMethodDeclaration(fn)) return fn.getName();
  return fn.getFirstAncestorByKind(SyntaxKind.VariableDeclaration)?.getName();
}

/**
 * A project helper is a guard when it gets the user and throws or redirects
 * when there is none (requireUser), and a getter when it only returns the user.
 */
export class HelperRoles {
  private memo = new Map<FunctionLike, HelperRole>();

  constructor(private readonly guardNames: string[]) {}

  roleOf(fn: FunctionLike | undefined): HelperRole {
    if (!fn) return "none";
    const hit = this.memo.get(fn);
    if (hit) return hit;
    this.memo.set(fn, "none");
    const role = this.compute(fn);
    this.memo.set(fn, role);
    return role;
  }

  isGetterCall(call: Node): boolean {
    return isUserGetterCall(call) || this.roleOf(calleeFunction(call)) === "getter";
  }

  isGuardCall(call: Node): boolean {
    const fn = calleeFunction(call);
    const callee = Node.isCallExpression(call) ? call.getExpression().getText() : "";
    return this.guardNames.includes(callee) || this.roleOf(fn) === "guard";
  }

  private compute(fn: FunctionLike): HelperRole {
    const name = functionName(fn);
    if (name && this.guardNames.includes(name)) return "guard";
    const getters = callsIn(fn).filter((c) => enclosingFunction(c) === fn && this.isGetterCall(c));
    if (!getters.length) return "none";
    const ifs = fn.getDescendantsOfKind(SyntaxKind.IfStatement).filter((i) => enclosingFunction(i) === fn);
    const throwsOnMissingUser = getters.some((g) => {
      const names = boundNames(g);
      return ifs.some(
        (i) =>
          i.getStart() > g.getStart() &&
          refersTo(i.getExpression(), names, g) &&
          stops(i.getThenStatement(), false),
      );
    });
    return throwsOnMissingUser ? "guard" : "getter";
  }
}

export function refersTo(condition: Node, names: Set<string>, getter: Node): boolean {
  if (condition.containsRange(getter.getPos(), getter.getEnd())) return true;
  return condition.getDescendantsOfKind(SyntaxKind.Identifier).some((id) => names.has(id.getText())) ||
    (Node.isIdentifier(condition) && names.has(condition.getText()));
}
