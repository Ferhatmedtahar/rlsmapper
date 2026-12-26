import type { RuleMeta } from "../context.js";

export const meta: RuleMeta = {
  id: "S07",
  title: "Security definer function with a loose search path",
  severity: "medium",
  summary: "Without a fixed search_path, a caller can shadow the objects the function uses.",
};
