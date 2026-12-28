# rlsmapper

Find every Next.js endpoint and Supabase edge function that bypasses RLS, before it ships.

The Supabase secret key (service role) skips row level security. rlsmapper maps every route handler, server action, API route and edge function that uses it, checks that each one verifies the user and filters by the row's owner, and checks your policies, functions and views. It only reports. It never changes your code.

```sh
npx rlsmapper scan
```

```
Endpoints that bypass RLS
  PATCH app/api/notes/[id]/route.ts       notes     no user check
  POST app/api/notes/route.ts             notes     getSession only
  GET app/api/notes/[id]/route.ts         notes     user checked

Findings
  HIGH     C02  Secret-key query with no user check
             Uses the secret key on notes without checking who is calling.
             app/api/notes/[id]/route.ts:22
             fix: Call supabase.auth.getUser() on a normal client first and return 401 when there is no user.
```

Exit code 1 means at least one high or critical finding the tool is sure about.

## Where it runs

| | |
| --- | --- |
| CLI | `scan`, `pull`, `baseline`, `init`, `test` ([packages/cli](packages/cli)) |
| Pre-commit hook | `rlsmapper scan --staged` with lefthook, husky or pre-commit ([integrations/pre-commit](integrations/pre-commit)) |
| GitHub Action | Job summary, SARIF and a failing check on pull requests ([integrations/github-action](integrations/github-action)) |
| Agent skill | One `SKILL.md` for AI editors ([integrations/skill](integrations/skill/rlsmapper)) |

Each one only calls the core package. Delete any of them and the rest keep working.

## What it checks

App code (Next.js App Router, Pages API routes, server actions, Supabase edge functions):

| Rule | Finds |
| --- | --- |
| C01 | Endpoint uses the secret key (inventory, info only) |
| C02 | Secret-key query with no user check |
| C03 | User checked, but the query isn't filtered by the owner column |
| C04 | Owner id taken from params, body, form data or action arguments |
| C05 | `getSession()` used as the server-side check |
| C06 | Secret key in a `NEXT_PUBLIC_` variable, hard-coded, or used in a client component |
| C07 | Security definer function called with `rpc()` and no user check |
| C08 | Edge function with `verify_jwt = false` that uses the secret key and has no check of its own |

Database (replayed from `supabase/migrations` in an in-memory Postgres, or read from the live database):

| Rule | Finds |
| --- | --- |
| S01 | Table with RLS off in an exposed schema |
| S02 | Write policy whose condition is just `true` |
| S03 | `auth.uid() IS NULL OR ...`, which lets anonymous callers in |
| S04 | Policy that reads `user_metadata` |
| S05 | Policy with no `TO` role |
| S06 | Security definer function anyone can call that never checks the caller |
| S07 | Security definer function with no fixed `search_path` |
| S08 | View without `security_invoker` |
| S09 | Storage policy with no owner or folder condition |
| S10 | Users can update their own `role`, `plan` or `credits` column (low confidence) |

Two real users, against a local Supabase (`rlsmapper test`):

| Rule | Finds |
| --- | --- |
| D01 | Signed in as user B, the Data API returns user A's rows |
| D02 | Signed in as user B, an update or delete reaches user A's rows |
| D03 | With no user at all, the Data API returns rows |

Each rule lives in its own folder under `packages/core/src/rules`, with its text, its logic and a bad and a safe fixture.

## Commands

| Command | What it does |
| --- | --- |
| `rlsmapper scan` | Scans code and schema. `--staged` for hooks, `--format json\|markdown\|sarif`, `--fail-on` |
| `rlsmapper baseline` | Saves today's findings to `.rlsmapper/baseline.json`, so only new ones block |
| `rlsmapper pull` | Reads the live schema into `.rlsmapper/schema.json`. `--check` compares instead of writing |
| `rlsmapper init` | Adds the GitHub workflow; `--nightly` adds the live-schema check |
| `rlsmapper test` | Two-user test against `supabase start`. Refuses any non-local URL |

## Two-user test

```sh
supabase start
eval "$(supabase status -o env)"
npx rlsmapper test
```

It creates two throwaway users, inserts one row owned by user A in each table it can seed, then tries to read, change and delete that row as user B and to read the table with no user. It cleans up the rows and users afterwards. Tables it can't seed are listed as not tested.

## No migration files?

If you built your schema in the SQL editor, read it from the live database instead. Use a read-only role.

```sh
RLSMAPPER_DATABASE_URL="postgresql://..." npx rlsmapper pull
```

This writes `.rlsmapper/schema.json` (tables, policies, grants, function settings; no rows, no function bodies, no credentials). Commit it, and `scan` and the hook check your code against it without a connection. Pull again when the schema changes; `scan` warns after 7 days.

## Configuration

`rlsmapper.config.json` at the project root, all optional:

```json
{
  "guards": ["requireUser"],
  "publicTables": ["posts"],
  "ownerColumns": { "notes": "author_id" },
  "ignorePaths": ["scripts/"],
  "adminRoles": ["admin", "supervisor"],
  "adminPaths": ["admin", "dashboard"],
  "roleGuards": ["requireAdmin"]
}
```

- `guards`: your own helpers that verify the user and throw or redirect when there is none. Helpers that call `getUser()` and throw or `redirect()` are found without this.
- `publicTables`: tables anyone may read.
- `ownerColumns`: owner columns the policies don't show.
- `adminRoles`: the role names that mean admin in your app. Default `["admin"]`.
- `adminPaths`: folders or route names that hold admin endpoints, such as `app/api/admin`. Default `["admin"]`. An endpoint there that checks a user is signed in but never looks at a role is reported as worth a look, because any signed-in user could call it.
- `roleGuards`: your own helpers that check the role, if the scan doesn't spot them.

Silence one finding with a reason, using the name shown next to its group:

```ts
// rlsmapper-ignore no-owner-filter: admin-only route, checked in the layout
```

The short ids (C03) still work. A suppression without a reason is reported and not applied.

## Reading the output

While it runs, the scan shows each step with a spinner. At the end it gives a score out of 100, with one rating each for the database, your endpoints and the secret key. Each problem costs points by how serious it is, and any critical problem keeps the score under 50. The score is also in `--format json` and the PR comment.

Findings are grouped by problem, five rows per group, with one fix line each. `✖` groups block the build, `!` groups are worth a look, and low-confidence findings are hidden but counted.

- `--only no-user-check` lists one group in full.
- `--all` shows every row and the hidden findings.
- `--map` lists every endpoint that uses the secret key.
- `--format json` has everything, including each migration statement that couldn't run.

The scan skips git worktrees (such as `.claude/worktrees`), other checkouts inside the repo, editor folders and anything in `.gitignore`.

## Limits

- Next.js and TypeScript or JavaScript only. Direct Postgres clients (Drizzle, Prisma, postgres.js) aren't read yet.
- Static analysis follows helpers one call deep. Anything it can't resolve is reported at low confidence, never as a pass.
- Database rules read what migrations create. Changes made only in the dashboard need `rlsmapper pull`.
- On 20 public Next.js and Supabase apps, 10 of the 12 findings that block a build were real holes. See [docs/precision.md](docs/precision.md).

## Development

```sh
pnpm install
pnpm test          # rules, sample apps, CLI
pnpm build
pnpm scan:leaky    # scan the vulnerable sample app
```

Layout:

```
packages/core       analysis: schema, endpoint map, rules, reports
packages/cli        the rlsmapper command, one folder per command
integrations/       pre-commit, github-action, skill
fixtures/           notes-leaky and notes-safe sample apps
site/               the website (Astro)
docs/               security review, precision run, roadmap, publishing
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to add a rule and [SECURITY.md](SECURITY.md) to report a problem in the scanner.

MIT licensed.
