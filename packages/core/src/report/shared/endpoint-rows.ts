import type { Endpoint, GuardKind } from "../../endpoints/model.js";

const GUARD_LABEL: Record<GuardKind, string> = {
  verified: "user checked",
  unchecked: "user not checked",
  "session-only": "getSession only",
  webhook: "signed webhook",
  "cron-secret": "secret header",
  none: "no user check",
};

export interface EndpointRow {
  label: string;
  location: string;
  targets: string;
  guard: string;
  risky: boolean;
}

/** One row per endpoint that uses the secret key, with its weakest check. */
export function endpointRows(endpoints: Endpoint[]): EndpointRow[] {
  const order: GuardKind[] = ["none", "unchecked", "session-only", "cron-secret", "webhook", "verified"];
  return endpoints
    .filter((e) => e.calls.some((c) => c.privileged))
    .map((e) => {
      const calls = e.calls.filter((c) => c.privileged);
      const weakest = calls.map((c) => c.guard).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ?? "none";
      return {
        label: e.label,
        location: `${e.entry.file}:${e.line}`,
        targets: [...new Set(calls.map((c) => c.target ?? "?"))].join(", "),
        guard: GUARD_LABEL[weakest],
        risky: weakest === "none" || weakest === "unchecked" || weakest === "session-only",
      };
    });
}
