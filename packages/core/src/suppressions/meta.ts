export const meta = {
  id: "I01",
  title: "Suppression without a reason",
  name: "suppression-without-reason",
  headline: ["ignore comment has no reason", "ignore comments have no reason"],
  fix: "Write the reason after a colon.",
  severity: "low" as const,
  summary: "Every rlsmapper-ignore comment needs a reason after a colon.",
};

const RULE = String.raw`(?:[A-Z]\d{2}|[a-z][a-z-]+)`;

export const IGNORE_COMMENT = new RegExp(String.raw`rlsmapper-ignore\s+(${RULE}(?:\s*,\s*${RULE})*)(?:\s*:\s*(.*?))?\s*(?:\*\/)?\s*$`);
