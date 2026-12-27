import { parseArgs } from "node:util";
import type { SchemaMode, Severity } from "@rlsmapper/core";

export type Format = "terminal" | "json" | "markdown" | "sarif";

export interface ScanCliOptions {
  dir: string;
  format: Format;
  failOn: Severity;
  schema: SchemaMode;
  staged: boolean;
  all: boolean;
  only?: string;
  map: boolean;
  color: boolean;
  useBaseline: boolean;
  files: { json?: string; markdown?: string; sarif?: string };
}

const FORMATS: Format[] = ["terminal", "json", "markdown", "sarif"];
const FAIL_ON: Severity[] = ["critical", "high", "medium"];
const SCHEMA: SchemaMode[] = ["auto", "migrations", "snapshot", "none"];

function oneOf<T extends string>(value: string | undefined, allowed: T[], fallback: T, flag: string): T {
  if (value === undefined) return fallback;
  if (!(allowed as string[]).includes(value)) throw new Error(`${flag} must be one of: ${allowed.join(", ")}`);
  return value as T;
}

export function parseScanOptions(args: string[]): ScanCliOptions {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      format: { type: "string" },
      "fail-on": { type: "string" },
      schema: { type: "string" },
      staged: { type: "boolean", default: false },
      all: { type: "boolean", default: false },
      "show-info": { type: "boolean", default: false },
      only: { type: "string" },
      map: { type: "boolean", default: false },
      "no-color": { type: "boolean", default: false },
      "no-baseline": { type: "boolean", default: false },
      json: { type: "string" },
      markdown: { type: "string" },
      sarif: { type: "string" },
    },
  });
  if (positionals.length > 1) throw new Error("scan takes one folder at most.");
  return {
    dir: positionals[0] ?? ".",
    format: oneOf(values.format, FORMATS, "terminal", "--format"),
    failOn: oneOf(values["fail-on"], FAIL_ON, "high", "--fail-on"),
    schema: oneOf(values.schema, SCHEMA, "auto", "--schema"),
    staged: values.staged ?? false,
    all: (values.all ?? false) || (values["show-info"] ?? false),
    ...(values.only ? { only: values.only } : {}),
    map: values.map ?? false,
    useBaseline: !values["no-baseline"],
    color: !values["no-color"] && !process.env.NO_COLOR && process.stdout.isTTY === true,
    files: { json: values.json, markdown: values.markdown, sarif: values.sarif },
  };
}
