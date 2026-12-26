import type { Finding, Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { endpointRows } from "../shared/endpoint-rows.js";
import { countsText, summarize } from "../shared/summary.js";
import { palette } from "./colors.js";

export interface TerminalOptions {
  color: boolean;
  failOn: Severity;
  showInfo: boolean;
}

const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "");
const pad = (s: string, n: number) => (s.length >= n ? s : s + " ".repeat(n - s.length));

function findingLines(f: Finding, p: ReturnType<typeof palette>): string[] {
  const where = f.location ? `${f.location.file}${f.location.line ? `:${f.location.line}` : ""}` : "";
  return [
    `  ${p.severity[f.severity](pad(f.severity.toUpperCase(), 9))}${p.bold(f.rule)}  ${f.title}`,
    `             ${clean(f.message)}`,
    `             ${p.dim(clean(where))}`,
    `             ${p.green("fix:")} ${clean(f.fix)}`,
  ];
}

export function renderTerminal(result: ScanResult, opts: TerminalOptions): string {
  const p = palette(opts.color);
  const out: string[] = [];
  const s = result.schema;
  out.push(
    s.label === "none"
      ? `${p.bold("Schema")}     none found`
      : `${p.bold("Schema")}     ${s.label} · ${s.tables} tables · ${s.policies} policies`,
  );
  out.push(`${p.bold("Endpoints")}  ${result.endpoints.length} found`, "");

  const rows = endpointRows(result.endpoints);
  if (rows.length) {
    out.push(p.bold("Endpoints that bypass RLS"));
    const w = Math.min(60, Math.max(...rows.map((r) => r.label.length)) + 2);
    const t = Math.min(30, Math.max(...rows.map((r) => r.targets.length)) + 2);
    for (const r of rows) out.push(`  ${pad(clean(r.label), w)}${pad(clean(r.targets), t)}${r.risky ? p.red(r.guard) : p.green(r.guard)}`);
    out.push("");
  }

  const visible = result.findings.filter((f) => !f.suppressed && !f.baselined && (opts.showInfo || f.severity !== "info"));
  if (visible.length) {
    out.push(p.bold("Findings"));
    for (const f of visible) out.push(...findingLines(f, p), "");
  }

  for (const w of [...result.warnings, ...s.warnings]) out.push(p.yellow(`warning: ${w}`));
  const summary = summarize(result.findings, opts.failOn);
  out.push(
    `${countsText(summary)}${summary.suppressed ? ` · ${summary.suppressed} suppressed` : ""}${summary.baselined ? ` · ${summary.baselined} in baseline` : ""}`,
    summary.blocking ? p.red(`${summary.blocking} blocking`) : p.green("Nothing blocking"),
  );
  return out.join("\n");
}
