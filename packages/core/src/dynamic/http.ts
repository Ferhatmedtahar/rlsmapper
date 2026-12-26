export interface Keys {
  publishable: string;
  secret: string;
}

export interface CallOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  /** The API key sent as apikey; the user's token, when there is one, goes in Authorization. */
  key: string;
  token?: string;
  body?: unknown;
  schema?: string;
  prefer?: string;
}

export interface CallResult {
  status: number;
  data: unknown;
}

export async function call(base: URL, path: string, opts: CallOptions): Promise<CallResult> {
  const headers: Record<string, string> = { apikey: opts.key, Authorization: `Bearer ${opts.token ?? opts.key}` };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.prefer) headers.Prefer = opts.prefer;
  if (opts.schema && opts.schema !== "public") {
    headers["Accept-Profile"] = opts.schema;
    headers["Content-Profile"] = opts.schema;
  }
  const res = await fetch(new URL(path, base), {
    method: opts.method ?? "GET",
    headers,
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const text = await res.text();
  let data: unknown = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // keep the raw text
  }
  return { status: res.status, data };
}

export const rowsOf = (r: CallResult): Record<string, unknown>[] => (Array.isArray(r.data) ? (r.data as Record<string, unknown>[]) : []);
