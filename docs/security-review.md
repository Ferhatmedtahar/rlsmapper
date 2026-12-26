# Security review of rlsmapper v0.1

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

## Known limits and follow-ups

1. **A migration that never ends can hang a scan.** PGlite ignores `statement_timeout` (tested). The scanner is meant for your own repository, where this is unlikely. Follow-up: replay in a worker thread with a time limit.
2. Without `--ca-file`, `pull` doesn't verify the server certificate, like libpq's `sslmode=require`. Follow-up: bundle Supabase's root certificate so verification is on by default for Supabase hosts.
3. `pull` is tested through its pieces (TLS settings, redaction, argument checks, and the catalog queries against PGlite), not yet against a real remote Postgres.
4. Static analysis can be fooled by code written to hide from it (dynamic table names, clients passed through many layers). Those cases are reported at low confidence, never as passes.
5. `pnpm audit --prod` (Dec 26) reports 9 advisories (2 high), all in `css-what` and `domutils` under `site > astro > svgo`. They only affect the website's build step, which parses our own SVG files, and none touch the scanner packages. Follow-up: update Astro once it ships patched versions.
