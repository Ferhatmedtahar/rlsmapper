import { randomInt, randomUUID } from "node:crypto";

/** A value for a required column, or undefined when the type isn't simple enough to make one up. */
export function sampleValue(type: string, primaryKey: boolean): unknown {
  if (type.endsWith("[]")) return [];
  if (/^(text|character varying|character|citext)/.test(type)) return primaryKey ? `rlsmapper-${randomUUID()}` : "rlsmapper-test";
  if (/^(integer|bigint|smallint)/.test(type)) return primaryKey ? randomInt(1_000_000, 2_000_000_000) : 1;
  if (/^(numeric|real|double precision)/.test(type)) return 1;
  if (type === "boolean") return false;
  if (type === "uuid") return randomUUID();
  if (type === "date") return new Date().toISOString().slice(0, 10);
  if (/^timestamp|^time/.test(type)) return new Date().toISOString();
  if (type === "json" || type === "jsonb") return {};
  return undefined;
}
