import { parseArgs } from "node:util";

export interface PullCliOptions {
  dir: string;
  envName: string;
  caFile?: string;
  check: boolean;
}

export function parsePullOptions(args: string[]): PullCliOptions {
  if (args.some((a) => a === "--db-url" || a.startsWith("--db-url=") || /^postgres(ql)?:\/\//.test(a))) {
    throw new Error(
      "Pass the connection string in an environment variable, not on the command line, so it stays out of your shell history. Example: RLSMAPPER_DATABASE_URL=... rlsmapper pull",
    );
  }
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { "db-url-env": { type: "string" }, "ca-file": { type: "string" }, check: { type: "boolean", default: false } },
  });
  return { dir: positionals[0] ?? ".", envName: values["db-url-env"] ?? "RLSMAPPER_DATABASE_URL", caFile: values["ca-file"], check: values.check ?? false };
}
