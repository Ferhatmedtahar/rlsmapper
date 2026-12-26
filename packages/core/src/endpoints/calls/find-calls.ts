import { Node, type CallExpression } from "ts-morph";
import { callsIn, literalString, unwrap, type FunctionLike } from "../ast.js";
import type { ClientResolver } from "../clients/resolver.js";
import type { DataCall } from "../model.js";
import { readChain, type Chain } from "./chain.js";

export interface FoundCall {
  node: CallExpression;
  call: Omit<DataCall, "guard" | "ownerValue">;
  chain: Chain;
}

function clientAndSchema(receiver: Node): { client: Node; schema: string; storage: boolean } {
  const r = unwrap(receiver);
  if (Node.isPropertyAccessExpression(r) && r.getName() === "storage") {
    return { client: r.getExpression(), schema: "storage", storage: true };
  }
  if (Node.isCallExpression(r)) {
    const callee = r.getExpression();
    if (Node.isPropertyAccessExpression(callee) && callee.getName() === "schema") {
      return { client: callee.getExpression(), schema: literalString(r.getArguments()[0]) ?? "public", storage: false };
    }
  }
  return { client: r, schema: "public", storage: false };
}

/** Every .from(), .rpc() and .storage.from() made on a Supabase client inside a function. */
export function findDataCalls(fn: FunctionLike, resolver: ClientResolver): FoundCall[] {
  const out: FoundCall[] = [];
  for (const node of callsIn(fn)) {
    const callee = node.getExpression();
    if (!Node.isPropertyAccessExpression(callee)) continue;
    const method = callee.getName();
    if (method !== "from" && method !== "rpc") continue;
    const { client, schema, storage } = clientAndSchema(callee.getExpression());
    const kind = resolver.kindOf(client);
    if (kind === "none") continue;
    const chain = readChain(node);
    out.push({
      node,
      chain,
      call: {
        kind: storage ? "storage" : method === "rpc" ? "rpc" : "table",
        schema,
        target: literalString(node.getArguments()[0]) ?? null,
        operations: method === "rpc" ? [] : chain.operations,
        privileged: kind === "privileged",
        line: node.getStartLineNumber(),
        file: "",
      },
    });
  }
  return out;
}
