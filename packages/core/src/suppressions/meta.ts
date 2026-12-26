export const meta = {
  id: "I01",
  title: "Suppression without a reason",
  severity: "low" as const,
  summary: "Every rlsmapper-ignore comment needs a reason after a colon.",
};

export const IGNORE_COMMENT = /rlsmapper-ignore\s+([A-Z]\d{2}(?:\s*,\s*[A-Z]\d{2})*)(?:\s*:\s*(.*?))?\s*(?:\*\/)?\s*$/;
