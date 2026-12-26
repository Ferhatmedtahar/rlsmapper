import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

const USER_METADATA = /raw_user_meta_data|user_metadata/i;

export function check(ctx: DatabaseContext): Finding[] {
  return ctx.snapshot.policies
    .filter((p) => USER_METADATA.test(p.using ?? "") || USER_METADATA.test(p.withCheck ?? ""))
    .map((p) =>
      makeFinding({
        rule: meta.id,
        title: meta.title,
        severity: meta.severity,
        confidence: "high",
        message: `Policy "${p.name}" on ${p.schema}.${p.table} reads user_metadata, which every user can change about themselves.`,
        fix: "Use app_metadata, which only the server can set, or a roles table users can't write.",
        location: { file: ctx.sourceLabel },
        object: `${p.schema}.${p.table}`,
        symbol: p.name,
      }),
    );
}
