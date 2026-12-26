# Contributing

## Add a rule

Each rule is one folder:

```
packages/core/src/rules/database/s11-short-name/
  meta.ts           id, title, severity, one-line summary
  check.ts          the logic: (context) => findings
  fixtures/bad.sql  must make the rule fire
  fixtures/safe.sql must keep it quiet
```

Code rules live in `packages/core/src/rules/code/`, with `fixtures/bad/` and `fixtures/safe/` as small project folders. Two-user rules live in `packages/core/src/rules/dynamic/`; their SQL fixtures run against a stand-in Supabase backed by PGlite (`packages/core/test/fake-supabase.ts`).

Then add the rule to the folder's `index.ts` and to `packages/core/src/rules/catalog.ts`. The shared tests pick up the fixtures by themselves.

Rules of thumb:

- Every rule has a safe twin. If you can't write one, the rule is too broad.
- Report what you can't resolve at low confidence. Never treat it as a pass.
- Only high-confidence findings at high or critical severity block a build.
- Messages are one plain sentence. Never print a secret value.

## Run the checks

```sh
pnpm install
pnpm typecheck
pnpm test
```

## Code style

Short files, one job each, few comments. A module keeps its own data next to its logic.
