import { Node, SyntaxKind, type Expression, type SourceFile } from "ts-morph";

export type FunctionLike = Node & { getBody(): Node | undefined };

export function isFunctionLike(n: Node): n is FunctionLike {
  return (
    Node.isFunctionDeclaration(n) ||
    Node.isArrowFunction(n) ||
    Node.isFunctionExpression(n) ||
    Node.isMethodDeclaration(n)
  );
}

/** Strips await, parentheses, `!`, `as` and `satisfies`. */
export function unwrap(e: Node): Node {
  let cur = e;
  for (;;) {
    if (
      Node.isAwaitExpression(cur) ||
      Node.isParenthesizedExpression(cur) ||
      Node.isNonNullExpression(cur) ||
      Node.isAsExpression(cur) ||
      Node.isSatisfiesExpression(cur) ||
      Node.isTypeAssertion(cur)
    ) {
      cur = cur.getExpression();
    } else return cur;
  }
}

/** Declarations an identifier refers to, following imports to their source. */
export function declarationsOf(id: Node): Node[] {
  const sym = id.getSymbol();
  if (!sym) return [];
  const target = sym.isAlias() ? sym.getAliasedSymbol() ?? sym : sym;
  return target.getDeclarations();
}

/** The function node behind a declaration: a function, or a const set to an arrow/function expression. */
export function functionOfDeclaration(d: Node): FunctionLike | undefined {
  if (isFunctionLike(d)) return d;
  if (Node.isVariableDeclaration(d)) {
    const init = d.getInitializer();
    if (init) {
      const u = unwrap(init);
      if (isFunctionLike(u)) return u;
    }
  }
  return undefined;
}

/** The project function a call goes to, if the callee is a plain identifier we can resolve. */
export function calleeFunction(call: Node): FunctionLike | undefined {
  if (!Node.isCallExpression(call)) return undefined;
  const callee = unwrap(call.getExpression());
  if (!Node.isIdentifier(callee)) return undefined;
  for (const d of declarationsOf(callee)) {
    const fn = functionOfDeclaration(d);
    if (fn && !fn.getSourceFile().isInNodeModules() && !fn.getSourceFile().isDeclarationFile()) return fn;
  }
  return undefined;
}

export function enclosingFunction(n: Node): FunctionLike | undefined {
  return n.getFirstAncestor((a) => isFunctionLike(a)) as FunctionLike | undefined;
}

/** String value of a literal argument, or undefined when dynamic. */
export function literalString(e: Node | undefined): string | undefined {
  if (!e) return undefined;
  const u = unwrap(e);
  if (Node.isStringLiteral(u) || Node.isNoSubstitutionTemplateLiteral(u)) return u.getLiteralValue();
  return undefined;
}

/** Directives at the top of a file or function body, such as "use server". */
export function directivesOf(container: SourceFile | Node): string[] {
  const statements = Node.isSourceFile(container)
    ? container.getStatements()
    : Node.isBlock(container)
      ? container.getStatements()
      : [];
  const out: string[] = [];
  for (const s of statements) {
    if (!Node.isExpressionStatement(s)) break;
    const v = literalString(s.getExpression());
    if (v === undefined) break;
    out.push(v);
  }
  return out;
}

export function callsIn(n: Node) {
  return n.getDescendantsOfKind(SyntaxKind.CallExpression);
}

export function nameOfCallee(call: Node): string | undefined {
  if (!Node.isCallExpression(call)) return undefined;
  const callee = unwrap(call.getExpression());
  if (Node.isIdentifier(callee)) return callee.getText();
  if (Node.isPropertyAccessExpression(callee)) return callee.getName();
  return undefined;
}

export type { Expression };
