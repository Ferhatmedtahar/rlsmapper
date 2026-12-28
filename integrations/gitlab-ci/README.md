# GitLab CI

Add the job in [`.gitlab-ci.yml`](./.gitlab-ci.yml) to your own `.gitlab-ci.yml`. It runs on merge requests and on the default branch, fails when a high or critical finding is certain, and keeps the report as `rlsmapper.md` in the job's artifacts.

To read the live schema instead of migrations, run `rlsmapper pull` locally with a read-only role and commit `.rlsmapper/schema.json`. The job needs no database and no secrets.
