import type { Chain } from "./calls/chain.js";
import type { HelperRoles } from "./guards/helper-role.js";
import type { ValueSource } from "./model.js";
import { sourceOf, type TraceScope } from "./values/source.js";
import { Node } from "ts-morph";
import { unwrap } from "./ast.js";

function payloadOwner(payload: Node | undefined, column: string): Node | undefined | null {
  if (!payload) return undefined;
  const p = unwrap(payload);
  const obj = Node.isArrayLiteralExpression(p) ? p.getElements().map(unwrap)[0] : p;
  if (!obj || !Node.isObjectLiteralExpression(obj)) return null;
  const prop = obj.getProperty(column);
  if (prop && Node.isPropertyAssignment(prop)) return prop.getInitializer();
  if (prop && Node.isShorthandPropertyAssignment(prop)) return prop.getNameNode();
  return undefined;
}

/**
 * Where the value on the owner column comes from: a filter for reads,
 * updates and deletes, and the payload for inserts.
 * Returns null when it can't be told (for example a payload built elsewhere).
 */
export function ownerValue(chain: Chain, column: string, scope: TraceScope, roles: HelperRoles): ValueSource | "missing" | null {
  const isInsert = chain.operations.some((o) => o === "insert" || o === "upsert");
  const filter = chain.filters.find((f) => f.column === column);
  if (filter) return sourceOf(filter.value, scope, roles);
  if (!isInsert) return "missing";
  const value = payloadOwner(chain.payload, column);
  if (value === null) return null;
  return value ? sourceOf(value, scope, roles) : "missing";
}
