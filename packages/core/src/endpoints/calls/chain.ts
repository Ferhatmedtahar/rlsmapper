import { Node, type CallExpression } from "ts-morph";
import { literalString, unwrap } from "../ast.js";
import type { Operation } from "../model.js";

const OPERATIONS: Operation[] = ["select", "insert", "update", "upsert", "delete"];

export interface Filter {
  column: string;
  value: Node;
}

export interface Chain {
  operations: Operation[];
  filters: Filter[];
  payload?: Node;
}

function filtersFromMatch(arg: Node | undefined): Filter[] {
  const obj = arg ? unwrap(arg) : undefined;
  if (!obj || !Node.isObjectLiteralExpression(obj)) return [];
  return obj.getProperties().flatMap((p) => {
    if (Node.isPropertyAssignment(p)) return [{ column: p.getName().replace(/['"]/g, ""), value: p.getInitializerOrThrow() }];
    if (Node.isShorthandPropertyAssignment(p)) return [{ column: p.getName(), value: p.getNameNode() }];
    return [];
  });
}

/** Reads the builder chain after .from('table'): its operations, filters and payload. */
export function readChain(start: CallExpression): Chain {
  const chain: Chain = { operations: [], filters: [] };
  let node: Node = start;
  for (;;) {
    const access = node.getParent();
    const call = access?.getParent();
    if (!access || !Node.isPropertyAccessExpression(access) || !call || !Node.isCallExpression(call)) break;
    if (call.getExpression() !== access) break;
    const name = access.getName();
    const args = call.getArguments();
    if ((OPERATIONS as string[]).includes(name)) {
      chain.operations.push(name as Operation);
      if (name !== "select" && name !== "delete") chain.payload = args[0];
    } else if (name === "eq") {
      const column = literalString(args[0]);
      if (column && args[1]) chain.filters.push({ column, value: args[1] });
    } else if (name === "filter" && literalString(args[1]) === "eq") {
      const column = literalString(args[0]);
      if (column && args[2]) chain.filters.push({ column, value: args[2] });
    } else if (name === "match") {
      chain.filters.push(...filtersFromMatch(args[0]));
    }
    node = call;
  }
  return chain;
}
