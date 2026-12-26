import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

export function check(ctx: DatabaseContext): Finding[] {
  const { snapshot } = ctx;
  return snapshot.functions
    .filter((f) => f.securityDefiner && !f.returnsTrigger && snapshot.exposedSchemas.includes(f.schema))
    .filter((f) => (f.anonCanExecute || f.authenticatedCanExecute) && !f.bodyReadsCaller)
    .map((f) => {
      const signature = `${f.schema}.${f.name}(${f.args})`;
      return makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "medium",
        message: `${signature} runs with its owner's rights, ${f.anonCanExecute ? "anon" : "authenticated"} can call it with rpc(), and it never reads auth.uid() or auth.jwt().`,
        fix: `Check the caller inside the function, make it security invoker, or revoke execute on function ${signature} from anon, authenticated.`,
        location: { file: ctx.sourceLabel },
        object: `${f.schema}.${f.name}`,
      });
    });
}
