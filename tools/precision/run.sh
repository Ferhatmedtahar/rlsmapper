#!/usr/bin/env bash
# Clones the corpus into a temporary folder, scans each project and prints the
# blocking findings per rule. Nothing from the projects is kept in this repo.
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
cli="$repo_root/packages/cli/dist/index.js"

while read -r name; do
  [ -z "$name" ] && continue
  dir="$work/${name//\//__}"
  git clone -q --depth 1 "https://github.com/$name" "$dir"
  node "$cli" scan "$dir" --format json --no-baseline > "$dir.json" || true
done < "$repo_root/docs/precision/corpus.txt"

node "$repo_root/tools/precision/summary.mjs" "$work"
echo "Clones and reports are in $work"
