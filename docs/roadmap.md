# Roadmap

## Done

- v0.1: core, 18 static rules, CLI `scan` and `pull`, pre-commit hook, GitHub Action, agent skill, sample apps, website.
- v0.2: baseline, schema cache for the hook, time limit on migration replay, `init` with a nightly live-schema check, `pull --check`, sticky pull request comment, two-user test (D01 to D03), precision run on 20 real apps (83%), real Postgres extensions in the replay, monorepo support, npm packaging.

## Your decisions

- Publish to npm (steps in [publishing.md](publishing.md)).
- Report the real holes found during the precision run privately to their maintainers.
- Open the splinter issue proposing S02, S03, S04 and S06 (a public post).
- List the Action on the GitHub Marketplace.

## Later

1. Measure recall: plant holes in copies of real apps and count what the scan misses.
2. Run `rlsmapper test` against `supabase start` in CI once GitHub Actions can run on the account.
3. Direct Postgres clients (Drizzle, Prisma, postgres.js).
4. Other frameworks (SvelteKit, Remix) behind the same endpoint interface.
5. Bundle Supabase's root certificate so `pull` verifies the server by default.
