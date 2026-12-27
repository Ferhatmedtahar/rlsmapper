import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S09",
  title: "Storage open to everyone",
  name: "open-storage",
  headline: ["storage policy doesn't check the owner", "storage policies don't check the owner"],
  fix: "Limit the policy to the user's own folder.",
  severity: "high",
  summary: "A policy on storage.objects with no owner or folder condition.",
};
