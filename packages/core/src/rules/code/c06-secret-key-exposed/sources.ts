import { readFileSync } from "node:fs";
import path from "node:path";
import { Node, SyntaxKind, type SourceFile } from "ts-morph";
import { directivesOf } from "../../../endpoints/ast.js";
import type { ClientResolver } from "../../../endpoints/clients/resolver.js";
import { envVarName, isSecretKeyLiteral, SECRET_ENV_NAME } from "../../../endpoints/clients/key.js";
import { walkFiles } from "../../../project/walk.js";

export interface Exposure {
  file: string;
  line: number;
  message: string;
  /** Stable name for the baseline: the variable name or the kind of exposure. */
  key: string;
}

const PUBLIC_SECRET = (name: string) => name.startsWith("NEXT_PUBLIC_") && SECRET_ENV_NAME.test(name);

export function publicSecretEnvReads(sf: SourceFile, file: string): Exposure[] {
  return [...sf.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression), ...sf.getDescendantsOfKind(SyntaxKind.ElementAccessExpression)]
    .filter((n) => PUBLIC_SECRET(envVarName(n) ?? ""))
    .map((n) => ({ file, line: n.getStartLineNumber(), key: envVarName(n) ?? "env", message: `${envVarName(n)} is a NEXT_PUBLIC_ variable, so Next.js puts it in the browser bundle.` }));
}

export function hardCodedSecrets(sf: SourceFile, file: string): Exposure[] {
  return [...sf.getDescendantsOfKind(SyntaxKind.StringLiteral), ...sf.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral)]
    .filter((n) => isSecretKeyLiteral(n.getLiteralValue()))
    .map((n) => ({ file, line: n.getStartLineNumber(), key: "hard-coded-key", message: "A Supabase secret key is written in the source code (value hidden)." }));
}

export function clientComponentUse(sf: SourceFile, file: string, resolver: ClientResolver): Exposure[] {
  if (!directivesOf(sf).includes("use client")) return [];
  return sf
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .filter((c) => resolver.kindOf(c) === "privileged" || PUBLIC_SECRET(envVarName(c) ?? ""))
    .filter((c) => !Node.isCallExpression(c.getParent()))
    .map((c) => ({ file, line: c.getStartLineNumber(), key: "client-component", message: "A client component creates or uses a client with the secret key." }));
}

export function envFileExposures(root: string): Exposure[] {
  const files = walkFiles(root, (rel) => /(^|\/)\.env(\.[\w.-]+)?$/.test(rel), { respectGitignore: false });
  return files.flatMap((file) =>
    readFileSync(path.join(root, file), "utf8")
      .split(/\r?\n/)
      .map((line, i) => ({ key: /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1], line: i + 1 }))
      .filter((l) => l.key && PUBLIC_SECRET(l.key))
      .map((l) => ({ file, line: l.line, key: l.key!, message: `${l.key} is a NEXT_PUBLIC_ variable, so Next.js puts it in the browser bundle.` })),
  );
}
