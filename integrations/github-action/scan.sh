#!/usr/bin/env bash
# Inputs arrive as environment variables, never pasted into the script,
# so a crafted input can't inject shell commands.
set -uo pipefail

summary_file="$(mktemp)"
node "$RLSMAPPER_CLI" scan "$SCAN_PATH" \
  --fail-on "$FAIL_ON" \
  --schema "$SCHEMA" \
  --sarif "$SARIF_FILE" \
  --markdown "$summary_file" \
  --no-color
status=$?

if [ -n "${GITHUB_STEP_SUMMARY:-}" ] && [ -f "$summary_file" ]; then
  cat "$summary_file" >> "$GITHUB_STEP_SUMMARY"
fi
echo "sarif-file=$SARIF_FILE" >> "${GITHUB_OUTPUT:-/dev/null}"
rm -f "$summary_file"
exit "$status"
