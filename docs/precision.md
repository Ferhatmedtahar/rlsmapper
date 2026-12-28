# Precision on real projects

The release bar from the plan: at least 8 in 10 findings that block a build must be real.

## Run of Dec 28, 2026

Same 20 projects, current version, no configuration. Findings are now counted once per endpoint or object, not once per table.

| | |
| --- | --- |
| Endpoints mapped | 380, of which 36 use the secret key |
| Projects with something to fix | 4 of 20 |
| Places to fix | 10 |
| Real holes among them | 8 (80%) |
| Worth a look | 76 |
| Scores | 16 Great, 3 Needs work, 1 Critical |
| Median scan time | 2.7 s |

The 2 places to fix that aren't holes are the same as in the first run: a public docs search that reads with the secret key on purpose, and a public profile view.

## Run of Dec 26, 2026

20 public Next.js and Supabase repositories from GitHub search, shallow clones of their default branch, scanned with no configuration. The list is in [precision/corpus.txt](precision/corpus.txt).

Blocking findings (high or critical, high confidence), after tuning:

| Rule | Blocking | Real | Intended or needs config |
| --- | --- | --- | --- |
| C02 | 8 | 7 | 1 (a public docs search that reads with the secret key on purpose) |
| S01 | 3 | 3 | 0 |
| S08 | 1 | 0 | 1 (a public profile view, meant to skip RLS) |
| **Total** | **12** | **10** | **2** |

Precision: 10 of 12, 83%. Before tuning it was 10 of 31, 32%.

Which project each real finding came from is kept out of this repository on purpose. They are unpatched holes in other people's code, and the right step is a private report to each maintainer.

## What the run changed

- Hard-coded keys in test, fixture and script files drop to low confidence (19 false alarms in a scanner's own test suite).
- A secret header check now counts when the secret is read into a variable first (`const secret = Deno.env.get(...)`).
- A call to a project helper that always throws, like `raise(401)`, counts as stopping the request.
- Monorepos: the `supabase` folder is found a few levels down, for example `apps/database/supabase`.
- Migrations that use pgvector, uuid-ossp, pgcrypto, citext, pg_trgm, hstore or moddatetime now replay with the real extensions.
- When the schema doesn't name a table's owner column, a filter on `user_id`, `owner_id`, `author_id` and similar is treated as one, at medium confidence.
- `SUPABASE_SERVICE_KEY` style names count as the secret key.

## Not measured yet

- Recall: how many real holes the scan misses. 10 of the 20 projects had no migrations in the repo, so only code rules ran there.
- Medium-confidence findings, which never block: S05 (46), C02 medium (14), S07 (10).

## Run it again

```sh
bash tools/precision/run.sh
```
