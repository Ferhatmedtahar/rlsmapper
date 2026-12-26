# Security review of rlsmapper

What the tool touches, what it never touches, and the choices made to keep it safe. Reviewed on Dec 26, 2026.

## What it reads

| Input | How | Notes |
| --- | --- | --- |
| Project source files | Parsed with the TypeScript compiler (ts-morph) | Never executed. Symlinks are skipped and the walk never leaves the project folder. `node_modules`, `.git`, `.next`, `dist` and similar are skipped. |
| `supabase/migrations/*.sql` | Replayed into PGlite, an in-memory Postgres compiled to WebAssembly | No network, no host file system, nothing persists. |
| `.env*` files | Read line by line for variable **names** only | Values are never stored, printed or compared. |
| `rlsmapper.config.json` | `JSON.parse` | Plain JSON on purpose, so the scanner never runs project code (unlike a `.ts` config). |
| `tsconfig.json` | Read for `paths` and `baseUrl` only | |
| Live database (`pull` only) | node-postgres | See below. |

## The live database (`rlsmapper pull`)

- The connection string comes only from an environment variable (`RLSMAPPER_DATABASE_URL`, or the name given with `--db-url-env`). The CLI refuses a connection string on the command line, so it stays out of shell history and process lists.
- Everything runs inside `BEGIN TRANSACTION READ ONLY` and ends with `ROLLBACK`.
- Only system catalogs are queried (`pg_class`, `pg_policies`, `pg_proc`, privileges). No table rows are read.
- Function bodies are tested inside the database (`prosrc ~* 'auth.uid'`) and only the yes/no answer leaves it, because a body can hold a hard-coded key.
- Timeouts: 10 s to connect, 15 s per statement.
- TLS is required for every host except localhost. `sslmode=disable` is refused for remote hosts. With `--ca-file`, the server certificate is verified; without it, the link is encrypted but the certificate isn't checked, and the CLI says so. SSL parameters in the URL are stripped so they can't weaken these settings.
- Error messages pass through `redact()`, which removes the connection string, the password (raw and URL-decoded) and any `user:password@` pair.
- The docs recommend a read-only role.

## What it writes

- `.rlsmapper/schema.json` (only with `pull`): table names, RLS flags, grants, policy expressions, function names and settings. No rows, credentials or function bodies. Policy expressions can contain literals such as an email address; they are the same text your migrations would hold.
- Report files only where you ask with `--json`, `--markdown` or `--sarif`.
- Nothing else. No telemetry, no network calls except the explicit `pull` connection.

## Output safety

- A hard-coded secret key is reported as "value hidden"; the value is never printed.
- Terminal output strips control characters from names that come from the project or database, so a crafted policy or file name can't inject terminal escape codes.
- Markdown output escapes Markdown and HTML characters before it goes into a GitHub job summary.

## GitHub Action

- Inputs reach the script as environment variables, never pasted into shell code, so a crafted input can't inject commands.
- Third-party actions are pinned to commit SHAs.
- The example workflow asks only for `contents: read`. SARIF upload needs `security-events: write`, which is opt-in.
- `pnpm install --frozen-lockfile` uses the committed lockfile; pnpm 10 doesn't run dependency install scripts unless allowed.

## Pre-commit hook

- Gets staged files with `git diff --cached` through `execFileSync` with an argument list (no shell).
- Needs no database or network.

## Two-user test (`rlsmapper test`)

- Refuses any API URL that isn't local (`localhost`, `127.0.0.1`, `::1`, `host.docker.internal`, `kong`), because it creates users and writes rows. There is no flag to override this.
- Creates two users with random emails on the reserved `example.test` domain and random 24-byte passwords that are never printed or stored.
- Seeds one row per table, then deletes the rows and both users in a `finally` block, even when a check fails.
- Keys come from environment variables (the names `supabase status -o env` prints), never from arguments.

## Schema cache (pre-commit hook)

- Only `scan --staged` uses it. CI and full scans always replay the migrations.
- It lives outside the repository (`node_modules/.cache/rlsmapper`, or the system temp folder), with owner-only permissions, so nobody can commit a cache file that stands in for the real schema.
- The key is a SHA-256 of the bootstrap SQL, the exposed schemas and every migration file's path and content.

## GitHub Action comment

- Updates only a comment that starts with its hidden marker and was written by a bot, so it never edits a person's comment.
- The token and the report reach `curl` through environment variables and a file built with `jq`, never pasted into shell code.

## Known limits and follow-ups

1. Fixed: a migration that never ends used to hang a scan, because PGlite ignores `statement_timeout`. Replay now runs in a worker thread that is stopped after 60 s (`RLSMAPPER_REPLAY_TIMEOUT_MS`), and the scan fails instead of hanging. A test covers it.
2. Without `--ca-file`, `pull` doesn't verify the server certificate, like libpq's `sslmode=require`. Follow-up: bundle Supabase's root certificate so verification is on by default for Supabase hosts.
3. `pull` is tested through its pieces (TLS settings, redaction, argument checks, and the catalog queries against PGlite), not yet against a real remote Postgres. `test` is tested against a stand-in Supabase backed by PGlite with real RLS policies, not yet against `supabase start`, which needs Docker.
4. Static analysis can be fooled by code written to hide from it (dynamic table names, clients passed through many layers). Those cases are reported at low confidence, never as passes.
5. `pnpm audit --prod` (Dec 26) reports 9 advisories (2 high), all in `css-what` and `domutils` under `site > astro > svgo`. They only affect the website's build step, which parses our own SVG files, and none touch the scanner packages. Follow-up: update Astro once it ships patched versions.
