import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const counts = new Map();
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const report = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
  for (const f of report.findings) {
    if (f.severity === "info") continue;
    const key = `${f.rule} ${f.confidence}${f.confidence === "high" && ["high", "critical"].includes(f.severity) ? " (blocking)" : ""}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
}
for (const [key, n] of [...counts].sort()) console.log(`${String(n).padStart(4)}  ${key}`);
