import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { makeFinding, type Finding } from "../findings/finding.js";
import { ruleInfo } from "../rules/catalog.js";
import { IGNORE_COMMENT, meta } from "./meta.js";

interface Ignore {
  rules: string[];
  reason: string;
  line: number;
}

function ignoreAt(lines: string[], line: number): Ignore | undefined {
  for (const n of [line, line - 1]) {
    const m = IGNORE_COMMENT.exec(lines[n - 1] ?? "");
    if (m?.[1]) return { rules: m[1].split(/\s*,\s*/).map((r) => ruleInfo(r)?.id ?? r), reason: (m[2] ?? "").trim(), line: n };
  }
  return undefined;
}

/** Applies `// rlsmapper-ignore C03: reason` comments on the finding's line or the line above. */
export function applySuppressions(root: string, findings: Finding[]): Finding[] {
  const cache = new Map<string, string[]>();
  const linesOf = (file: string) => {
    if (!cache.has(file)) {
      const abs = path.join(root, file);
      cache.set(file, existsSync(abs) ? readFileSync(abs, "utf8").split(/\r?\n/) : []);
    }
    return cache.get(file)!;
  };
  const extra = new Map<string, Finding>();
  const out = findings.map((f) => {
    if (!f.location?.line) return f;
    const ignore = ignoreAt(linesOf(f.location.file), f.location.line);
    if (!ignore || !ignore.rules.includes(f.rule)) return f;
    if (ignore.reason) return { ...f, suppressed: { reason: ignore.reason } };
    const missing = makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: "high",
      message: `The rlsmapper-ignore comment for ${ignore.rules.join(", ")} has no reason, so it was not applied.`,
      fix: "Write the reason after a colon, e.g. // rlsmapper-ignore C03: admin-only route, checked in layout",
      location: { file: f.location.file, line: ignore.line },
      symbol: ignore.rules.join(","),
    });
    extra.set(missing.fingerprint, missing);
    return f;
  });
  return [...out, ...extra.values()];
}
