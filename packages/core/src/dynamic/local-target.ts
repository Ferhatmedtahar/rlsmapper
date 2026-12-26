const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal", "kong"]);

/** The two-user test writes rows, so it only ever runs against a local Supabase. */
export function assertLocalTarget(apiUrl: string): URL {
  let url: URL;
  try {
    url = new URL(apiUrl);
  } catch {
    throw new Error("The Supabase API URL is not a valid URL.");
  }
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error(
      `rlsmapper test only runs against a local Supabase (supabase start), never ${url.hostname}, because it creates users and writes rows.`,
    );
  }
  return url;
}
