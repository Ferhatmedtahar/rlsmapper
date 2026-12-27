import { SEVERITY_ORDER, type Finding, type Severity } from "../../findings/finding.js";
import { isBlocking } from "../../findings/gate.js";
import { ruleInfo, type RuleSummary } from "../../rules/catalog.js";
import { subjectOf, targetOf, whereOf } from "./labels.js";

export type Bucket = "fix" | "look" | "hidden";

export interface Row {
  subject: string;
  targets: string[];
  where: string;
}

export interface Group {
  rule: RuleSummary;
  bucket: Bucket;
  severity: Severity;
  rows: Row[];
}

export function bucketOf(f: Finding, failOn: Severity): Bucket {
  if (f.suppressed || f.baselined || f.severity === "info") return "hidden";
  if (isBlocking(f, failOn)) return "fix";
  if (f.confidence === "low" || f.severity === "low") return "hidden";
  return "look";
}

/** One row per endpoint or object, listing every table it touches. */
function rowsOf(findings: Finding[]): Row[] {
  const rows = new Map<string, Row>();
  for (const f of findings) {
    const subject = subjectOf(f);
    const key = f.endpoint ? subject : `${subject}|${f.object}`;
    const row = rows.get(key) ?? { subject, targets: [], where: whereOf(f) };
    const table = targetOf(f);
    if (table && !row.targets.includes(table)) row.targets.push(table);
    rows.set(key, row);
  }
  return [...rows.values()];
}

export function groupFindings(findings: Finding[], failOn: Severity): Group[] {
  const byKey = new Map<string, Finding[]>();
  for (const f of findings) {
    const key = `${bucketOf(f, failOn)}|${f.rule}`;
    byKey.set(key, [...(byKey.get(key) ?? []), f]);
  }
  const order: Bucket[] = ["fix", "look", "hidden"];
  return [...byKey.entries()]
    .map(([key, list]) => {
      const [bucket, rule] = key.split("|") as [Bucket, string];
      const info = ruleInfo(rule) ?? { id: rule, name: rule, title: rule, headline: [rule, rule], fix: "", severity: list[0]!.severity, summary: "", kind: "code", folder: "" };
      const severity = list.map((f) => f.severity).sort((a, b) => SEVERITY_ORDER[b] - SEVERITY_ORDER[a])[0]!;
      return { rule: info as RuleSummary, bucket, severity, rows: rowsOf(list) };
    })
    .sort(
      (a, b) =>
        order.indexOf(a.bucket) - order.indexOf(b.bucket) ||
        SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] ||
        b.rows.length - a.rows.length,
    );
}
