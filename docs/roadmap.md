# Roadmap

## v0.1 (this branch)

- Core: schema from migrations (PGlite) or a live-database snapshot; endpoint map for Next.js route handlers, server actions, Pages API routes and edge functions.
- Rules: S01 to S10, C01 to C08, I01 for suppressions without a reason.
- Reports: terminal, JSON, Markdown, SARIF.
- CLI: `scan` (with `--staged`), `pull`.
- Pre-commit hook, GitHub Action, agent skill.
- Sample apps `notes-leaky` and `notes-safe`; a bad and a safe fixture per rule.
- Website (Astro, one page).

## Next

1. Run on about 20 real open-source Next.js + Supabase apps and tune rules until 8 in 10 high findings are real.
2. `rlsmapper test`: the two-user check (D01 to D03) against a local Supabase in CI.
3. Baseline file so CI fails only on new findings.
4. Sticky pull request comment from the Action.
5. Nightly workflow that re-reads the live schema and reports drift from the snapshot.
6. Replay migrations in a worker thread with a time limit.
7. Publish to npm and the GitHub Marketplace (your decision).

## Later

Direct Postgres clients (Drizzle, Prisma, postgres.js), other frameworks, splinter pull requests for S02, S03, S04 and S06.
