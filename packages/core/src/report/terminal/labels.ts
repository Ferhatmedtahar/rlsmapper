import type { Finding } from "../../findings/finding.js";

const ROUTE = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) (?:.*\/)?app\/(.*?)\/?route\.[a-z]+$/;
const PAGES = /^API (?:.*\/)?pages\/(api\/.*?)(?:\/index)?\.[a-z]+$/;
const ACTION = /^server action (\S+) \(/;

/** "DELETE /api/notes/[id]" instead of "DELETE app/api/notes/[id]/route.ts". */
export function endpointName(endpoint: string): string {
  const route = ROUTE.exec(endpoint);
  if (route) return `${route[1]} /${route[2]!.replace(/\([^/]+\)\/?/g, "")}`.replace(/\/$/, "") || `${route[1]} /`;
  const pages = PAGES.exec(endpoint);
  if (pages) return `/${pages[1]}`;
  const action = ACTION.exec(endpoint);
  if (action) return `${action[1]}() action`;
  return endpoint;
}

export function whereOf(f: Finding): string {
  if (!f.location) return "";
  return f.location.line ? `${f.location.file}:${f.location.line}` : f.location.file;
}

const EXPOSURE: Record<string, string> = {
  "client-component": "client component",
  "hard-coded-key": "secret key written in code",
};

/** What a finding is about, for one row of a group. */
export function subjectOf(f: Finding): string {
  if (f.endpoint) return endpointName(f.endpoint);
  if (f.rule === "C06") return EXPOSURE[f.symbol ?? ""] ?? f.symbol ?? "secret key";
  if (f.object && f.symbol && f.rule.startsWith("S")) return f.symbol;
  return f.object ?? f.symbol ?? whereOf(f);
}

/** The table a row touches, shown beside it. */
export function targetOf(f: Finding): string {
  if (f.endpoint || (f.symbol && f.rule.startsWith("S"))) return shortTable(f.object);
  return "";
}

export function shortTable(object: string | undefined): string {
  if (!object) return "";
  return object.replace(/^public\./, "").replace(/\.\?$/, "");
}
