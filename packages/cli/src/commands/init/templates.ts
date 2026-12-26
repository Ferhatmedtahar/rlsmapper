const ACTION = "Ferhatmedtahar/rlsmapper/integrations/github-action@main";
const CHECKOUT = "actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2";

export const PR_WORKFLOW_PATH = ".github/workflows/rlsmapper.yml";
export const NIGHTLY_WORKFLOW_PATH = ".github/workflows/rlsmapper-nightly.yml";

export const PR_WORKFLOW = `name: rlsmapper

on: pull_request

permissions:
  contents: read
  pull-requests: write

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: ${CHECKOUT}
      - uses: ${ACTION}
        with:
          fail-on: high
          comment: "true"
`;

export const NIGHTLY_WORKFLOW = `name: rlsmapper nightly

on:
  schedule:
    - cron: "0 3 * * *"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  live-schema:
    runs-on: ubuntu-latest
    steps:
      - uses: ${CHECKOUT}
      - uses: ${ACTION}
        with:
          check-live-schema: "true"
        env:
          RLSMAPPER_DATABASE_URL: \${{ secrets.RLSMAPPER_DATABASE_URL }}
`;

export const HOOK_LINE = "npx --no-install rlsmapper scan --staged";
