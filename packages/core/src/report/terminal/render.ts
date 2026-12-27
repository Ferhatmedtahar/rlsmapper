import path from "node:path";
import type { Severity } from "../../findings/finding.js";
import type { ScanResult } from "../../scan/scan.js";
import { palette } from "./colors.js";
import { scoreFindings } from "../shared/score.js";
import { groupFindings, type Group } from "./groups.js";
import { scoreLines } from "./score.js";

export interface TerminalOptions {
  color: boolean;
  failOn: Severity;
  /** Show every row of every group, hidden groups included. */
  all?: boolean;
  /** Only this rule, by id or plain name. */
  only?: string;
  /** Also print the map of endpoints that use the secret key. */
  map?: boolean;
}

const ROWS_SHOWN = 5;
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "");
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - s.length));

function groupLines(g: Group, opts: TerminalOptions, p: ReturnType<typeof palette>): string[] {
  const n = g.rows.length;
  const mark = g.bucket === "fix" ? p.red("✖") : g.bucket === "look" ? p.yellow("!") : p.dim("·");
  const out = [`${mark} ${p.bold(`${n} ${g.rule.headline[n === 1 ? 0 : 1]}`)}  ${p.dim(g.rule.name)}`];
  const rows = opts.all ? g.rows : g.rows.slice(0, ROWS_SHOWN);
  const w = Math.min(44, Math.max(...rows.map((r) => clean(r.subject).length)) + 2);
  const t = Math.min(28, Math.max(0, ...rows.map((r) => r.targets.join(", ").length)) + 2);
  for (const r of rows) {
    const targets = r.targets.length ? pad(cut(clean(r.targets.join(", ")), 26), t) : "";
    out.push(`    ${pad(cut(clean(r.subject), 42), w)}${targets}${p.dim(clean(r.where))}`);
  }
  if (rows.length < n) out.push(p.dim(`    … ${n - rows.length} more (rlsmapper scan --only ${g.rule.name})`));
  if (g.rule.fix) out.push(`    ${p.green("Fix:")} ${g.rule.fix}`);
  return [...out, ""];
}

function mapLines(result: ScanResult, p: ReturnType<typeof palette>): string[] {
  const privileged = result.endpoints.filter((e) => e.calls.some((c) => c.privileged));
  return [p.bold("Endpoints that use the secret key"), ...privileged.map((e) => `    ${clean(e.label)}`), ""];
}

export function renderTerminal(result: ScanResult, opts: TerminalOptions): string {
  const p = palette(opts.color);
  const s = result.schema;
  const secret = result.endpoints.filter((e) => e.calls.some((c) => c.privileged)).length;
  const schema = s.label === "none" ? "no schema found" : `${s.tables} tables from ${s.label}`;
  const out = [
    `${p.bold("rlsmapper")} ${p.dim(path.basename(result.root))}`,
    p.dim(`Checked ${result.endpoints.length} endpoints (${secret} use the secret key) and ${schema}.`),
    "",
  ];
  if (opts.map) out.push(...mapLines(result, p));

  let groups = groupFindings(result.findings, opts.failOn);
  if (opts.only) groups = groups.filter((g) => g.rule.id === opts.only || g.rule.name === opts.only);
  const shown = opts.all || opts.only ? groups : groups.filter((g) => g.bucket !== "hidden");
  for (const g of shown) out.push(...groupLines(g, opts, p));

  for (const w of [...result.warnings, ...s.warnings]) out.push(p.yellow(`Note: ${clean(w)}`), "");

  const fix = groups.filter((g) => g.bucket === "fix").reduce((sum, g) => sum + g.rows.length, 0);
  const look = groups.filter((g) => g.bucket === "look").reduce((sum, g) => sum + g.rows.length, 0);
  const hidden = groups.filter((g) => g.bucket === "hidden").reduce((sum, g) => sum + g.rows.length, 0);
  if (!opts.only) out.push(...scoreLines(scoreFindings(result.findings, opts.failOn), p));
  const parts = [fix ? p.red(`${fix} to fix`) : p.green("Nothing to fix"), look ? p.yellow(`${look} worth a look`) : ""];
  if (hidden && !opts.all) parts.push(p.dim(`${hidden} hidden (--all shows them)`));
  if (result.durationMs) parts.push(p.dim(`in ${(result.durationMs / 1000).toFixed(1)}s`));
  out.push(parts.filter(Boolean).join(" · "));
  if (fix) out.push(p.dim("Start with the first group. If a finding is intended, add // rlsmapper-ignore <name>: <reason> above it."));
  return out.join("\n");
}
