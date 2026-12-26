#!/usr/bin/env bash
# Inputs arrive as environment variables, never pasted into the script,
# so a crafted input can't inject shell commands.
set -uo pipefail

drift_status=0
if [ "${CHECK_LIVE_SCHEMA:-false}" = "true" ]; then
  node "$RLSMAPPER_CLI" pull "$SCAN_PATH" --check
  drift_status=$?
fi

summary_file="$(mktemp)"
node "$RLSMAPPER_CLI" scan "$SCAN_PATH" \
  --fail-on "$FAIL_ON" \
  --schema "$SCHEMA" \
  --sarif "$SARIF_FILE" \
  --markdown "$summary_file" \
  --no-color
status=$?

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  cat "$summary_file" >> "$GITHUB_STEP_SUMMARY"
fi
if [ "${POST_COMMENT:-false}" = "true" ] && [ -n "${PR_NUMBER:-}" ]; then
  bash "$ACTION_DIR/comment.sh" "$summary_file" || echo "::warning::Could not post the rlsmapper comment."
fi
echo "sarif-file=$SARIF_FILE" >> "${GITHUB_OUTPUT:-/dev/null}"
rm -f "$summary_file"

if [ "$status" -ne 0 ]; then exit "$status"; fi
exit "$drift_status"
