import { Node, SyntaxKind } from "ts-morph";
import { declarationsOf, functionOfDeclaration, isFunctionLike, unwrap, type FunctionLike } from "../ast.js";
import { classifyKey } from "./key.js";
import { isSupabaseCreateCall } from "./supabase-import.js";

export type ClientKind = "privileged" | "user" | "none";

const RANK: Record<ClientKind, number> = { none: 0, user: 1, privileged: 2 };
const strongest = (kinds: ClientKind[]): ClientKind =>
  kinds.reduce<ClientKind>((best, k) => (RANK[k] > RANK[best] ? k : best), "none");

/** Tracks which expressions produce a Supabase client, and whether it bypasses RLS. */
export class ClientResolver {
  private memo = new Map<Node, ClientKind>();
  private inProgress = new Set<Node>();

  isPrivilegedExpr(e: Node | undefined): boolean {
    return this.kindOf(e) === "privileged";
  }

  kindOf(e: Node | undefined): ClientKind {
    if (!e) return "none";
    return this.cached(unwrap(e), (u) => this.computeExpr(u));
  }

  factoryKind(fn: FunctionLike): ClientKind {
    return this.cached(fn, () => this.computeFactory(fn));
  }

  private cached(key: Node, compute: (n: Node) => ClientKind): ClientKind {
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    if (this.inProgress.has(key)) return "none";
    this.inProgress.add(key);
    try {
      const kind = compute(key);
      this.memo.set(key, kind);
      return kind;
    } finally {
      this.inProgress.delete(key);
    }
  }

  private computeExpr(u: Node): ClientKind {
    if (Node.isCallExpression(u)) {
      if (isSupabaseCreateCall(u)) return classifyKey(u.getArguments()[1]) === "secret" ? "privileged" : "user";
      const callee = unwrap(u.getExpression());
      if (!Node.isIdentifier(callee)) return "none";
      return strongest(
        declarationsOf(callee).map((d) => {
          const fn = functionOfDeclaration(d);
          return fn ? this.factoryKind(fn) : "none";
        }),
      );
    }
    if (Node.isIdentifier(u)) {
      return strongest(
        declarationsOf(u).map((d) => {
          if (!Node.isVariableDeclaration(d)) return "none";
          const init = d.getInitializer();
          return init && !isFunctionLike(unwrap(init)) ? this.kindOf(init) : "none";
        }),
      );
    }
    return "none";
  }

  private computeFactory(fn: FunctionLike): ClientKind {
    const body = fn.getBody();
    if (!body) return "none";
    if (!Node.isBlock(body)) return this.kindOf(body);
    return strongest(
      body
        .getDescendantsOfKind(SyntaxKind.ReturnStatement)
        .filter((r) => r.getFirstAncestor((a) => isFunctionLike(a)) === fn)
        .map((r) => this.kindOf(r.getExpression())),
    );
  }
}
