# Using rlsmapper

The [README](../README.md) covers the basics. This page has the details.

## Commands

| Command | What it does |
| --- | --- |
| `rlsmapper scan` | Scans code and schema. `--staged` for hooks, `--format json\|markdown\|sarif`, `--fail-on` |
| `rlsmapper baseline` | Saves today's findings to `.rlsmapper/baseline.json`, so only new ones block |
| `rlsmapper pull` | Reads the live schema into `.rlsmapper/schema.json`. `--check` compares instead of writing |
| `rlsmapper init` | Adds the GitHub workflow; `--nightly` adds the live-schema check |
| `rlsmapper test` | Two-user test against `supabase start`. Refuses any non-local URL |

## Reading the output

While it runs, the scan shows each step with a spinner. At the end it gives a score out of 100, with one rating each for the database, your endpoints and the secret key. Each problem costs points by how serious it is, and any critical problem keeps the score under 50. The score is also in `--format json` and the PR comment.

Findings are grouped by problem, five rows per group, with one fix line each. `✖` groups block the build, `!` groups are worth a look, and low-confidence findings are hidden but counted.

- `--only no-user-check` lists one group in full.
- `--all` shows every row and the hidden findings.
- `--map` lists every endpoint that uses the secret key.
- `--format json` has everything, including each migration statement that couldn't run.

The scan skips git worktrees (such as `.claude/worktrees`), other checkouts inside the repo, editor folders and anything in `.gitignore`.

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

## No migration files?

If you built your schema in the SQL editor, read it from the live database instead. Use a read-only role.

```sh
RLSMAPPER_DATABASE_URL="postgresql://..." npx rlsmapper pull
```

This writes `.rlsmapper/schema.json` (tables, policies, grants, function settings; no rows, no function bodies, no credentials). Commit it, and `scan` and the hook check your code against it without a connection. Pull again when the schema changes; `scan` warns after 7 days.

## Two-user test

```sh
supabase start
eval "$(supabase status -o env)"
npx rlsmapper test
```

It creates two throwaway users, inserts one row owned by user A in each table it can seed, then tries to read, change and delete that row as user B and to read the table with no user. It cleans up the rows and users afterwards. Tables it can't seed are listed as not tested.
