import { makeFinding, type Finding } from "../../../findings/finding.js";
import type { PolicyInfo } from "../../../schema/model.js";
import type { DatabaseContext } from "../context.js";
import { meta } from "./meta.js";

const SCOPED = /auth\.uid\(\)|auth\.jwt\(\)|\bowner(_id)?\b|foldername/i;

function isOpen(p: PolicyInfo): boolean {
  if (p.schema !== "storage" || p.table !== "objects" || !p.permissive) return false;
  const anon = p.roles.includes("public") || p.roles.includes("anon");
  const clients = anon || p.roles.includes("authenticated");
  if (!clients || SCOPED.test(`${p.using ?? ""} ${p.withCheck ?? ""}`)) return false;
  return p.command !== "SELECT" || anon;
}

export function check(ctx: DatabaseContext): Finding[] {
  return ctx.snapshot.policies.filter(isOpen).map((p) =>
    makeFinding({
      rule: meta.id,
      title: meta.title,
      severity: p.command === "SELECT" ? "medium" : meta.severity,
      confidence: "medium",
      message: `Policy "${p.name}" on storage.objects allows ${p.command} without checking the owner or the user's folder.`,
      fix: "Add a condition such as (select auth.uid())::text = (storage.foldername(name))[1].",
      location: { file: ctx.sourceLabel },
      object: "storage.objects",
      symbol: p.name,
    }),
  );
}
