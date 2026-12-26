import type { DataCall, Endpoint } from "../../endpoints/model.js";

export interface EndpointCall {
  endpoint: Endpoint;
  call: DataCall;
}

/** One entry per endpoint and target, so a route that reads a table three times is reported once. */
export function privilegedCalls(endpoints: Endpoint[], keep: (e: EndpointCall) => boolean): EndpointCall[] {
  const seen = new Set<string>();
  const out: EndpointCall[] = [];
  for (const endpoint of endpoints) {
    for (const call of endpoint.calls) {
      if (!call.privileged || !keep({ endpoint, call })) continue;
      const key = `${endpoint.label}|${call.kind}|${call.schema}.${call.target}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ endpoint, call });
    }
  }
  return out;
}

export function targetLabel(call: DataCall): string {
  const name = call.target ?? "an unknown table";
  if (call.kind === "rpc") return `function ${name}()`;
  if (call.kind === "storage") return `bucket ${name}`;
  return call.schema === "public" ? name : `${call.schema}.${name}`;
}
