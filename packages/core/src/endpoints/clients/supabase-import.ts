import { Node, SyntaxKind } from "ts-morph";
import { unwrap } from "../ast.js";

const SUPABASE_MODULES = new Set(["@supabase/supabase-js", "@supabase/ssr", "jsr:@supabase/supabase-js", "npm:@supabase/supabase-js"]);
const CREATE_FUNCTIONS = new Set(["createClient", "createServerClient", "createBrowserClient"]);
function moduleOfImport(d: Node): string | undefined {
  const decl = d.getFirstAncestorByKind(SyntaxKind.ImportDeclaration);
  return decl?.getModuleSpecifierValue();
}

function isSupabaseModule(spec: string | undefined): boolean {
  if (!spec) return false;
  return SUPABASE_MODULES.has(spec) || /^(npm:|jsr:)?@supabase\/(supabase-js|ssr)(@[^/]+)?$/.test(spec) ||
    /^https:\/\/esm\.sh\/@supabase\/supabase-js(@[^/]+)?$/.test(spec);
}

/** True for createClient / createServerClient imported from a Supabase package. */
export function isSupabaseCreateCall(call: Node): boolean {
  if (!Node.isCallExpression(call)) return false;
  const callee = unwrap(call.getExpression());
  if (Node.isIdentifier(callee)) {
    const sym = callee.getSymbol();
    for (const d of sym?.getDeclarations() ?? []) {
      if (Node.isImportSpecifier(d)) {
        const imported = d.getNameNode().getText();
        if (CREATE_FUNCTIONS.has(imported) && isSupabaseModule(moduleOfImport(d))) return true;
      }
    }
    return false;
  }
  if (Node.isPropertyAccessExpression(callee) && CREATE_FUNCTIONS.has(callee.getName())) {
    const obj = unwrap(callee.getExpression());
    if (Node.isIdentifier(obj)) {
      for (const d of obj.getSymbol()?.getDeclarations() ?? []) {
        if (Node.isNamespaceImport(d) && isSupabaseModule(moduleOfImport(d))) return true;
      }
    }
  }
  return false;
}
