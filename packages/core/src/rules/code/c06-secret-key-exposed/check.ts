import path from "node:path";
import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { CodeContext } from "../context.js";
import { meta } from "./meta.js";

const TEST_PATH = /(^|\/)(__tests__|__mocks__|tests?|fixtures?|e2e|scripts|examples?|mocks?)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
import { clientComponentUse, envFileExposures, hardCodedSecrets, publicSecretEnvReads } from "./sources.js";

export function check(ctx: CodeContext): Finding[] {
  const fromCode = ctx.project.getSourceFiles().flatMap((sf) => {
    const file = path.relative(ctx.root, sf.getFilePath()).split(path.sep).join("/");
    return [...publicSecretEnvReads(sf, file), ...hardCodedSecrets(sf, file), ...clientComponentUse(sf, file, ctx.map.resolver)];
  });
  return [...fromCode, ...envFileExposures(ctx.root)].map((e) =>
    makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: meta.severity,
      confidence: TEST_PATH.test(e.file) ? "low" : "high",
      message: TEST_PATH.test(e.file) ? `${e.message} It is in a test, fixture or script file.` : e.message,
      fix: "Keep the secret key in a server-only variable without the NEXT_PUBLIC_ prefix, use it only in server code, and rotate it if it was ever exposed.",
      location: { file: e.file, line: e.line },
      symbol: e.key,
    }),
  );
}
