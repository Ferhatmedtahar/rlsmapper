import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S07",
  title: "Security definer function with a loose search path",
  name: "definer-search-path",
  headline: ["security definer function has no fixed search_path", "security definer functions have no fixed search_path"],
  fix: "Add set search_path = '' to the function.",
  severity: "medium",
  summary: "Without a fixed search_path, a caller can shadow the objects the function uses.",
};
