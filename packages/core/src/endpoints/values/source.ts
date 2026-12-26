import { Node, SyntaxKind, type CallExpression } from "ts-morph";
import { unwrap, type FunctionLike } from "../ast.js";
import type { HelperRoles } from "../guards/helper-role.js";
import type { ValueSource } from "../model.js";

export interface TraceScope {
  entry: FunctionLike;
  /** Set when tracing inside a helper called from the entry point. */
  via?: { fn: FunctionLike; call: CallExpression; outer: TraceScope };
}

function fromParameter(param: Node, scope: TraceScope, roles: HelperRoles, depth: number): ValueSource[] {
  const owner = param.getParent();
  if (owner === scope.entry) return ["request"];
  if (scope.via && owner === scope.via.fn && Node.isParameterDeclaration(param)) {
    const params = (scope.via.fn as unknown as { getParameters(): Node[] }).getParameters();
    const index = params.indexOf(param);
    const arg = scope.via.call.getArguments()[index];
    if (arg) return collect(arg, scope.via.outer, roles, depth + 1);
  }
  return ["unknown"];
}

function fromDeclaration(d: Node, scope: TraceScope, roles: HelperRoles, depth: number): ValueSource[] {
  const param = Node.isParameterDeclaration(d) ? d : d.getFirstAncestorByKind(SyntaxKind.Parameter);
  if (param) return fromParameter(param, scope, roles, depth);
  const decl = Node.isVariableDeclaration(d) ? d : d.getFirstAncestorByKind(SyntaxKind.VariableDeclaration);
  const init = decl?.getInitializer();
  if (!init) return ["unknown"];
  const calls = [unwrap(init), ...init.getDescendantsOfKind(SyntaxKind.CallExpression)];
  if (calls.some((c) => roles.isGetterCall(c) || roles.isGuardCall(c))) return ["session"];
  return collect(init, scope, roles, depth + 1);
}

function collect(e: Node, scope: TraceScope, roles: HelperRoles, depth: number): ValueSource[] {
  if (depth > 12) return ["unknown"];
  const u = unwrap(e);
  if (Node.isStringLiteral(u) || Node.isNumericLiteral(u) || Node.isNoSubstitutionTemplateLiteral(u) ||
      Node.isTrueLiteral(u) || Node.isFalseLiteral(u) || Node.isNullLiteral(u)) return ["constant"];
  if (Node.isIdentifier(u) || Node.isShorthandPropertyAssignment(u)) {
    const decls = (u.getSymbol()?.getDeclarations() ?? []).filter((d) => !Node.isShorthandPropertyAssignment(d));
    const target = Node.isShorthandPropertyAssignment(u) ? u.getValueSymbol()?.getDeclarations() ?? [] : decls;
    return target.length ? target.flatMap((d) => fromDeclaration(d, scope, roles, depth)) : ["unknown"];
  }
  if (Node.isPropertyAccessExpression(u) || Node.isElementAccessExpression(u)) return collect(u.getExpression(), scope, roles, depth + 1);
  if (Node.isCallExpression(u)) {
    const callee = unwrap(u.getExpression());
    const parts = u.getArguments().flatMap((a) => collect(a, scope, roles, depth + 1));
    if (Node.isPropertyAccessExpression(callee)) parts.push(...collect(callee.getExpression(), scope, roles, depth + 1));
    return parts.length ? parts : ["unknown"];
  }
  if (Node.isTemplateExpression(u)) return u.getTemplateSpans().flatMap((s) => collect(s.getExpression(), scope, roles, depth + 1));
  if (Node.isBinaryExpression(u)) return [...collect(u.getLeft(), scope, roles, depth + 1), ...collect(u.getRight(), scope, roles, depth + 1)];
  if (Node.isConditionalExpression(u)) return [...collect(u.getWhenTrue(), scope, roles, depth + 1), ...collect(u.getWhenFalse(), scope, roles, depth + 1)];
  return ["unknown"];
}

/** Where a value comes from: the signed-in user, the request, a constant, or we can't tell. */
export function sourceOf(e: Node, scope: TraceScope, roles: HelperRoles): ValueSource {
  const all = collect(e, scope, roles, 0);
  if (all.includes("request")) return "request";
  if (all.includes("session")) return "session";
  if (all.length && all.every((s) => s === "constant")) return "constant";
  return "unknown";
}
