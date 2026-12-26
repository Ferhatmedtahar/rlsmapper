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
| CLI | `rlsmapper scan`, `rlsmapper pull` ([packages/cli](packages/cli)) |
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

Each rule lives in its own folder under `packages/core/src/rules`, with its text, its logic and a bad and a safe fixture.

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
  "ignorePaths": ["scripts/"]
}
```

- `guards`: your own helpers that verify the user and throw or redirect when there is none. Helpers that call `getUser()` and throw or `redirect()` are found without this.
- `publicTables`: tables anyone may read.
- `ownerColumns`: owner columns the policies don't show.

Silence one finding with a reason:

```ts
// rlsmapper-ignore C03: admin-only route, checked in the layout
```

A suppression without a reason is reported as I01 and not applied.

## Limits

- Next.js and TypeScript or JavaScript only. Direct Postgres clients (Drizzle, Prisma, postgres.js) aren't read yet.
- Static analysis follows helpers one call deep. Anything it can't resolve is reported at low confidence, never as a pass.
- Database rules read what migrations create. Changes made only in the dashboard need `rlsmapper pull`.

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
docs/               security review and roadmap
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to add a rule and [SECURITY.md](SECURITY.md) to report a problem in the scanner.

MIT licensed.
