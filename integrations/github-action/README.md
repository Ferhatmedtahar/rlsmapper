# GitHub Action

Runs `rlsmapper scan` on every pull request, writes the report to the job summary and a SARIF file, and fails the job on a certain high or critical finding.

```yaml
name: rlsmapper
on: pull_request

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: Ferhatmedtahar/rlsmapper/integrations/github-action@main
        with:
          fail-on: high
```

Pin the action to a commit SHA instead of `main` once there is a release.

To see findings in the Security tab, add `security-events: write` to `permissions` and upload the report. On private repositories this needs GitHub Code Security.

```yaml
      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: rlsmapper.sarif
```

## Inputs

| Input | Default | What it does |
| --- | --- | --- |
| `path` | `.` | Folder to scan |
| `fail-on` | `high` | Lowest severity that fails the job |
| `schema` | `auto` | `auto`, `migrations`, `snapshot` or `none` |
| `sarif-file` | `rlsmapper.sarif` | Where the SARIF report goes |

For a project with no migration files, commit `.rlsmapper/schema.json` from `rlsmapper pull` and the action checks code against it.

Removing this folder doesn't affect the CLI or the pre-commit hook.
