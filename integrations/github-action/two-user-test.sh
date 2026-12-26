#!/usr/bin/env bash
# Starts the project's own local Supabase in the runner, which applies its
# migrations, then signs two test users in and checks they can't reach each other's rows.
set -euo pipefail

supabase start --exclude studio,imgproxy,inbucket,logflare,vector,edge-runtime,supavisor
eval "$(supabase status -o env)"
export API_URL ANON_KEY SERVICE_ROLE_KEY PUBLISHABLE_KEY SECRET_KEY 2>/dev/null || true
status=0
node "$RLSMAPPER_CLI" test . || status=$?
supabase stop --no-backup
exit "$status"
