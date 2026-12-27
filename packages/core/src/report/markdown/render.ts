import type { Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { scoreFindings } from "../shared/score.js";
import { groupFindings } from "../terminal/groups.js";

const ROWS_SHOWN = 10;
const cell = (s: string) => s.replace(/[\\`*_|<>[\]]/g, (c) => `\\${c}`).replace(/\s+/g, " ");

export function renderMarkdown(result: ScanResult, failOn: Severity): string {
  const groups = groupFindings(result.findings, failOn).filter((g) => g.bucket !== "hidden");
  const fix = groups.filter((g) => g.bucket === "fix").reduce((n, g) => n + g.rows.length, 0);
  const look = groups.filter((g) => g.bucket === "look").reduce((n, g) => n + g.rows.length, 0);
  const score = scoreFindings(result.findings, failOn);
  const out = [
    "## rlsmapper",
    "",
    `**${score.total} / 100 ${score.label}** · database ${score.areas.database} · endpoints ${score.areas.endpoints} · secret key ${score.areas.secrets}`,
    "",
    fix ? `**${fix} to fix** · ${look} worth a look` : `Nothing to fix · ${look} worth a look`,
    "",
  ];
  for (const g of groups) {
    const n = g.rows.length;
    out.push(`### ${g.bucket === "fix" ? "✖" : "!"} ${n} ${cell(g.rule.headline[n === 1 ? 0 : 1])}`, "");
    for (const r of g.rows.slice(0, ROWS_SHOWN)) {
      out.push(`- ${cell(r.subject)}${r.targets.length ? ` (${cell(r.targets.join(", "))})` : ""} · ${cell(r.where)}`);
    }
    if (n > ROWS_SHOWN) out.push(`- … ${n - ROWS_SHOWN} more`);
    out.push("", `Fix: ${cell(g.rule.fix)}`, "");
  }
  for (const w of result.schema.warnings) out.push(`> ${cell(w)}`, "");
  return out.join("\n");
}
