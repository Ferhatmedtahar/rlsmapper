import { Node, SyntaxKind, type Statement } from "ts-morph";
import { calleeFunction, nameOfCallee, unwrap } from "../ast.js";
import { NEXT_EXITS, SESSION_GETTERS, USER_GETTERS } from "./patterns.js";

function authMethod(call: Node): string | undefined {
  if (!Node.isCallExpression(call)) return undefined;
  const callee = call.getExpression();
  if (!Node.isPropertyAccessExpression(callee)) return undefined;
  const owner = unwrap(callee.getExpression());
  const onAuth = Node.isPropertyAccessExpression(owner) && owner.getName() === "auth";
  return onAuth ? callee.getName() : undefined;
}

export const isUserGetterCall = (call: Node) => USER_GETTERS.includes(authMethod(call) ?? "");
export const isSessionGetterCall = (call: Node) => SESSION_GETTERS.includes(authMethod(call) ?? "");

/** A call to a project helper that always throws, such as raise(401, "..."). */
function isThrowingHelper(n: Node): boolean {
  const body = calleeFunction(n)?.getBody();
  return !!body && Node.isBlock(body) && body.getStatements().some((s) => Node.isThrowStatement(s));
}

export function isNextExitCall(n: Node): boolean {
  return Node.isCallExpression(n) && (NEXT_EXITS.includes(nameOfCallee(n) ?? "") || isThrowingHelper(n));
}

/** A statement that stops the request: return, throw, or redirect()/notFound(). */
export function stops(s: Statement | undefined, allowReturn: boolean): boolean {
  if (!s) return false;
  if (Node.isThrowStatement(s)) return true;
  if (Node.isReturnStatement(s)) {
    const e = s.getExpression();
    return allowReturn || (e !== undefined && isNextExitCall(unwrap(e)));
  }
  if (Node.isExpressionStatement(s)) return isNextExitCall(unwrap(s.getExpression()));
  if (Node.isBlock(s)) return s.getStatements().some((x) => stops(x, allowReturn));
  return false;
}

/** Names bound by `const { data: { user } } = await supabase.auth.getUser()` and similar. */
export function boundNames(call: Node): Set<string> {
  const decl = call.getFirstAncestorByKind(SyntaxKind.VariableDeclaration);
  const init = decl?.getInitializer();
  if (!decl || !init || !init.containsRange(call.getPos(), call.getEnd())) return new Set();
  const name = decl.getNameNode();
  if (Node.isIdentifier(name)) return new Set([name.getText()]);
  return new Set(name.getDescendantsOfKind(SyntaxKind.Identifier).map((i) => i.getText()));
}
