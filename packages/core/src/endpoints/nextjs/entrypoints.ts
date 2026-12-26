import { Node, SyntaxKind, type SourceFile } from "ts-morph";
import { directivesOf, functionOfDeclaration, isFunctionLike, unwrap, type FunctionLike } from "../ast.js";
import type { EntryPoint } from "../model.js";
import { HTTP_METHODS, PAGES_API_FILE, ROUTE_FILE } from "./patterns.js";

function exportedFunctions(sf: SourceFile): { name: string; fn: FunctionLike }[] {
  const out: { name: string; fn: FunctionLike }[] = [];
  for (const [name, decls] of sf.getExportedDeclarations()) {
    for (const d of decls) {
      if (d.getSourceFile() !== sf) continue;
      const fn = functionOfDeclaration(d) ?? wrappedHandler(d);
      if (fn) out.push({ name, fn });
    }
  }
  return out;
}

/** export const POST = withAuth(async (req) => {...}): analyze the inner handler. */
function wrappedHandler(d: Node): FunctionLike | undefined {
  if (!Node.isVariableDeclaration(d)) return undefined;
  const init = d.getInitializer();
  if (!init || !Node.isCallExpression(unwrap(init))) return undefined;
  const call = unwrap(init);
  if (!Node.isCallExpression(call)) return undefined;
  return call.getArguments().map((a) => unwrap(a)).find(isFunctionLike) as FunctionLike | undefined;
}

function inlineServerActions(sf: SourceFile, file: string): EntryPoint[] {
  return sf
    .getDescendants()
    .filter(isFunctionLike)
    .filter((fn) => {
      const body = fn.getBody();
      return body && Node.isBlock(body) && directivesOf(body).includes("use server");
    })
    .map((fn) => ({
      kind: "server-action" as const,
      file,
      name: nameOf(fn),
      fn,
    }));
}

function nameOf(fn: FunctionLike): string {
  if (Node.isFunctionDeclaration(fn)) return fn.getName() ?? "default";
  const decl = fn.getFirstAncestorByKind(SyntaxKind.VariableDeclaration);
  return decl?.getName() ?? "anonymous";
}

export function findNextEntryPoints(sf: SourceFile, file: string): EntryPoint[] {
  if (ROUTE_FILE.test(file)) {
    return exportedFunctions(sf)
      .filter((e) => HTTP_METHODS.includes(e.name))
      .map((e) => ({ kind: "route-handler", file, name: e.name, method: e.name, fn: e.fn }));
  }
  if (PAGES_API_FILE.test(file)) {
    return exportedFunctions(sf)
      .filter((e) => e.name === "default")
      .map((e) => ({ kind: "pages-api", file, name: "handler", fn: e.fn }));
  }
  if (directivesOf(sf).includes("use server")) {
    return exportedFunctions(sf).map((e) => ({ kind: "server-action", file, name: e.name, fn: e.fn }));
  }
  return inlineServerActions(sf, file);
}
