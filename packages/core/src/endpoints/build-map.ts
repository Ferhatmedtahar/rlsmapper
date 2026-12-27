import path from "node:path";
import type { Project, SourceFile } from "ts-morph";
import { calleeFunction, callsIn, type FunctionLike } from "./ast.js";
import { findDataCalls } from "./calls/find-calls.js";
import { ClientResolver } from "./clients/resolver.js";
import { findEdgeEntryPoints } from "./edge-functions/entrypoints.js";
import { guardBefore, strongestGuard } from "./guards/guard-before.js";
import { HelperRoles } from "./guards/helper-role.js";
import type { DataCall, Endpoint, EntryPoint } from "./model.js";
import { findNextEntryPoints } from "./nextjs/entrypoints.js";
import { middlewareChecksUser } from "./nextjs/middleware.js";
import { guessOwnerColumn } from "./owner-guess.js";
import { ownerValue } from "./ownership.js";
import type { TraceScope } from "./values/source.js";

export interface MapOptions {
  root: string;
  guardNames: string[];
  ownerColumns: Map<string, string>;
  verifyJwt: (functionName: string) => boolean;
  onFile?: (done: number, total: number) => void;
}

export interface EndpointMap {
  endpoints: Endpoint[];
  resolver: ClientResolver;
  /** middleware.ts gets the user, so it may protect some routes. */
  middlewareAuth: boolean;
}

function relative(root: string, sf: SourceFile): string {
  return path.relative(root, sf.getFilePath()).split(path.sep).join("/");
}

function labelOf(e: EntryPoint): string {
  if (e.kind === "route-handler") return `${e.method} ${e.file}`;
  if (e.kind === "edge-function") return `edge function ${e.name}`;
  if (e.kind === "pages-api") return `API ${e.file}`;
  return `server action ${e.name} (${e.file})`;
}

function callsFor(entry: EntryPoint, opts: MapOptions, resolver: ClientResolver, roles: HelperRoles): DataCall[] {
  const scopes: { fn: FunctionLike; scope: TraceScope; site?: import("ts-morph").CallExpression }[] = [
    { fn: entry.fn, scope: { entry: entry.fn } },
  ];
  for (const call of callsIn(entry.fn)) {
    const helper = calleeFunction(call);
    if (!helper || helper === entry.fn || resolver.factoryKind(helper) !== "none" || roles.roleOf(helper) !== "none") continue;
    scopes.push({ fn: helper, site: call, scope: { entry: entry.fn, via: { fn: helper, call, outer: { entry: entry.fn } } } });
  }
  return scopes.flatMap(({ fn, scope, site }) =>
    findDataCalls(fn, resolver).map((found) => {
        const inner = guardBefore(fn, found.node, roles);
        const guard = site ? strongestGuard(inner, guardBefore(entry.fn, site, roles)) : inner;
        const known = found.call.target ? opts.ownerColumns.get(`${found.call.schema}.${found.call.target}`) : undefined;
        const guessed = known ? undefined : guessOwnerColumn(found.chain);
        const owner = known ?? guessed;
        const value = owner && found.call.kind === "table" ? ownerValue(found.chain, owner, scope, roles) : undefined;
      return {
        ...found.call,
        file: relative(opts.root, found.node.getSourceFile()),
        guard,
        ...(value ? { ownerValue: value } : {}),
        ...(owner && value ? { ownerColumn: owner } : {}),
        ...(guessed && value ? { ownerGuessed: true } : {}),
      };
    }),
  );
}

export function buildEndpointMap(project: Project, opts: MapOptions): EndpointMap {
  const resolver = new ClientResolver();
  const roles = new HelperRoles(opts.guardNames);
  const endpoints: Endpoint[] = [];
  const sources = project.getSourceFiles();
  for (const [i, sf] of sources.entries()) {
    opts.onFile?.(i + 1, sources.length);
    const file = relative(opts.root, sf);
    const entries = [...findNextEntryPoints(sf, file), ...findEdgeEntryPoints(sf, file, opts.verifyJwt)];
    for (const entry of entries) {
      endpoints.push({ entry, label: labelOf(entry), line: entry.fn.getStartLineNumber(), calls: callsFor(entry, opts, resolver, roles) });
    }
  }
  const files = project.getSourceFiles().map((sf) => ({ sf, file: relative(opts.root, sf) }));
  return { endpoints, resolver, middlewareAuth: middlewareChecksUser(files, roles) };
}
