import type { Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { endpointRows } from "../shared/endpoint-rows.js";
import { countsText, summarize } from "../shared/summary.js";

const cell = (s: string) => s.replace(/[\\`*_|<>[\]]/g, (c) => `\\${c}`).replace(/\s+/g, " ");

export function renderMarkdown(result: ScanResult, failOn: Severity): string {
  const summary = summarize(result.findings, failOn);
  const out = [`## rlsmapper`, "", `${countsText(summary)} · ${summary.blocking ? `**${summary.blocking} blocking**` : "nothing blocking"}`, ""];
  const rows = endpointRows(result.endpoints);
  if (rows.length) {
    out.push("### Endpoints that bypass RLS", "", "| Endpoint | Tables | Check |", "| --- | --- | --- |");
    for (const r of rows) out.push(`| ${cell(r.label)} | ${cell(r.targets)} | ${r.risky ? `**${r.guard}**` : r.guard} |`);
    out.push("");
  }
  const visible = result.findings.filter((f) => !f.suppressed && !f.baselined && f.severity !== "info");
  if (visible.length) {
    out.push("### Findings", "", "| Severity | Rule | Where | What |", "| --- | --- | --- | --- |");
    for (const f of visible) {
      const where = f.location ? cell(`${f.location.file}${f.location.line ? `:${f.location.line}` : ""}`) : "";
      out.push(`| ${f.severity} | ${f.rule} | ${where} | ${cell(f.message)} |`);
    }
  }
  return out.join("\n");
}
