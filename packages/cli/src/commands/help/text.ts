export const HELP = `rlsmapper: find Next.js endpoints and edge functions that bypass Supabase RLS.

Usage
  rlsmapper scan [dir]     Scan a project (default: current folder)
  rlsmapper pull [dir]     Read the live database schema into .rlsmapper/schema.json
  rlsmapper baseline [dir] Save today's findings so only new ones block
  rlsmapper init [dir]     Add the GitHub workflow (--nightly for the live-schema check)
  rlsmapper test [dir]     Two-user test against a local Supabase (supabase start)
  rlsmapper --version

scan options
  --format <f>        terminal (default), json, markdown or sarif
  --fail-on <level>   critical, high (default) or medium
  --schema <mode>     auto (default), migrations, snapshot or none
  --staged            Only report on files staged in git (for pre-commit hooks)
  --all               Show every finding, including low-confidence ones
  --only <rule>       Only one rule, by name (no-user-check) or id (C02)
  --map               Also list every endpoint that uses the secret key
  --json <file>       Also write a JSON report to a file
  --markdown <file>   Also write a Markdown report to a file
  --sarif <file>      Also write a SARIF report to a file
  --no-baseline       Ignore .rlsmapper/baseline.json
  --no-color          Plain output

pull options
  --db-url-env <name> Env var that holds the connection string (default RLSMAPPER_DATABASE_URL)
  --ca-file <path>    CA certificate to verify the database server
  --check             Compare the live schema with the committed snapshot instead of writing it

Exit codes: 0 nothing blocking, 1 blocking findings, 2 the scan could not run.
`;
