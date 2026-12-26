#!/usr/bin/env bash
# Creates or updates one pull request comment, found by a hidden marker.
set -euo pipefail

report="$1"
marker="<!-- rlsmapper-report -->"
api="${GITHUB_API_URL:-https://api.github.com}/repos/${GITHUB_REPOSITORY}"
auth=(-H "Authorization: Bearer ${GITHUB_TOKEN}" -H "Accept: application/vnd.github+json")

body="$(jq -n --rawfile report "$report" --arg marker "$marker" '{body: ($marker + "\n" + $report)}')"
existing="$(curl -fsS "${auth[@]}" "$api/issues/${PR_NUMBER}/comments?per_page=100" \
  | jq -r --arg marker "$marker" '[.[] | select(.user.type == "Bot" and (.body | startswith($marker)))][0].id // empty')"

if [ -n "$existing" ]; then
  curl -fsS -X PATCH "${auth[@]}" "$api/issues/comments/${existing}" -d "$body" > /dev/null
else
  curl -fsS -X POST "${auth[@]}" "$api/issues/${PR_NUMBER}/comments" -d "$body" > /dev/null
fi
