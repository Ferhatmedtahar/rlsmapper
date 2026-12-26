import { Node, SyntaxKind } from "ts-morph";
import { declarationsOf, literalString, unwrap } from "../ast.js";

export const SECRET_ENV_NAME = /SERVICE_ROLE|SERVICE_KEY|SECRET/i;

export type KeyKind = "secret" | "user" | "unknown";

/** Name of the env var read by process.env.X, process.env["X"] or Deno.env.get("X"). */
export function envVarName(e: Node): string | undefined {
  const u = unwrap(e);
  if (Node.isPropertyAccessExpression(u) && u.getExpression().getText().replace(/\s/g, "") === "process.env") {
    return u.getName();
  }
  if (Node.isElementAccessExpression(u) && u.getExpression().getText().replace(/\s/g, "") === "process.env") {
    return literalString(u.getArgumentExpression());
  }
  if (Node.isCallExpression(u) && u.getExpression().getText().replace(/\s/g, "") === "Deno.env.get") {
    return literalString(u.getArguments()[0]);
  }
  return undefined;
}

export function jwtRole(token: string): string | undefined {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : undefined;
  } catch {
    return undefined;
  }
}

/** True when a literal is a Supabase secret key (new format or a service_role JWT). */
export function isSecretKeyLiteral(value: string): boolean {
  return value.startsWith("sb_secret_") || (value.startsWith("eyJ") && jwtRole(value) === "service_role");
}

export function classifyKey(e: Node | undefined, depth = 0): KeyKind {
  if (!e || depth > 6) return "unknown";
  const u = unwrap(e);
  const env = envVarName(u);
  if (env !== undefined) return SECRET_ENV_NAME.test(env) ? "secret" : "user";
  const lit = literalString(u);
  if (lit !== undefined) return isSecretKeyLiteral(lit) ? "secret" : "user";
  if (Node.isBinaryExpression(u)) {
    const kinds = [classifyKey(u.getLeft(), depth + 1), classifyKey(u.getRight(), depth + 1)];
    return kinds.includes("secret") ? "secret" : kinds.includes("user") ? "user" : "unknown";
  }
  if (Node.isConditionalExpression(u)) {
    const kinds = [classifyKey(u.getWhenTrue(), depth + 1), classifyKey(u.getWhenFalse(), depth + 1)];
    return kinds.includes("secret") ? "secret" : kinds.includes("user") ? "user" : "unknown";
  }
  if (Node.isPropertyAccessExpression(u)) {
    // Validated env objects, e.g. env.SUPABASE_SERVICE_ROLE_KEY from t3-env or zod.
    return /SERVICE_ROLE|SERVICE_KEY|SUPABASE_SECRET|SECRET_KEY/i.test(u.getName()) ? "secret" : "unknown";
  }
  if (Node.isIdentifier(u)) {
    if (/SERVICE_ROLE|SUPABASE_SECRET/i.test(u.getText())) return "secret";
    for (const d of declarationsOf(u)) {
      if (Node.isVariableDeclaration(d)) {
        const k = classifyKey(d.getInitializer(), depth + 1);
        if (k !== "unknown") return k;
      }
      if (Node.isBindingElement(d)) {
        // const { SUPABASE_SERVICE_ROLE_KEY } = process.env
        const prop = d.getPropertyNameNode()?.getText() ?? d.getName();
        const root = d.getFirstAncestorByKind(SyntaxKind.VariableDeclaration)?.getInitializer();
        if (root && unwrap(root).getText().replace(/\s/g, "") === "process.env") {
          return SECRET_ENV_NAME.test(prop) ? "secret" : "user";
        }
      }
    }
  }
  return "unknown";
}
