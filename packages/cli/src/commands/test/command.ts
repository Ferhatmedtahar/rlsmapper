import path from "node:path";
import { parseArgs } from "node:util";
import { runDynamicTests } from "@rlsmapper/core";
import { localSupabaseEnv } from "./env.js";
import { renderDynamic } from "./render.js";

export async function runTest(args: string[]): Promise<number> {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const env = localSupabaseEnv();
  if (!env.publishable || !env.secret) {
    process.stderr.write('Start Supabase locally and load its keys first: supabase start && eval "$(supabase status -o env)"\n');
    return 2;
  }
  const root = path.resolve(positionals[0] ?? ".");
  const result = await runDynamicTests(root, { apiUrl: env.apiUrl, keys: { publishable: env.publishable, secret: env.secret } });
  process.stdout.write(`${renderDynamic(result)}\n`);
  return result.findings.length ? 1 : 0;
}
