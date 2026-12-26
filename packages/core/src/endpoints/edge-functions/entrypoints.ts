import { Node, type SourceFile } from "ts-morph";
import { callsIn, declarationsOf, functionOfDeclaration, isFunctionLike, unwrap, type FunctionLike } from "../ast.js";
import type { EntryPoint } from "../model.js";

export const EDGE_FUNCTION_FILE = /(?:^|\/)supabase\/functions\/([^/_][^/]*)\/index\.(ts|js)$/;

function handlerOf(arg: Node | undefined): FunctionLike | undefined {
  if (!arg) return undefined;
  const u = unwrap(arg);
  if (isFunctionLike(u)) return u;
  if (Node.isIdentifier(u)) {
    for (const d of declarationsOf(u)) {
      const fn = functionOfDeclaration(d);
      if (fn) return fn;
    }
  }
  return undefined;
}

/** Deno.serve(handler) or serve(handler) from the std library. */
export function findEdgeEntryPoints(sf: SourceFile, file: string, verifyJwt: (name: string) => boolean): EntryPoint[] {
  const match = EDGE_FUNCTION_FILE.exec(file);
  if (!match?.[1]) return [];
  const name = match[1];
  return callsIn(sf)
    .filter((c) => /^(Deno\.serve|serve)$/.test(c.getExpression().getText().replace(/\s/g, "")))
    .map((c) => handlerOf(c.getArguments().at(-1)))
    .filter((fn): fn is FunctionLike => fn !== undefined)
    .map((fn) => ({ kind: "edge-function", file, name, fn, verifyJwt: verifyJwt(name) }));
}
