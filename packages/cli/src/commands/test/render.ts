import type { DynamicResult } from "@rlsmapper/core";

export function renderDynamic(result: DynamicResult): string {
  const n = result.tested.length;
  const out = [`Tested ${n} ${n === 1 ? "table" : "tables"} with two signed-in users and one anonymous caller.`];
  for (const s of result.skipped) out.push(`  not tested  ${s.table}: ${s.reason}`);
  out.push("");
  for (const f of result.findings) out.push(`  ${f.severity.toUpperCase().padEnd(9)}${f.rule}  ${f.message}`, `             fix: ${f.fix}`, "");
  out.push(result.findings.length ? `${result.findings.length} failed` : "Every tested table kept users apart.");
  return out.join("\n");
}
