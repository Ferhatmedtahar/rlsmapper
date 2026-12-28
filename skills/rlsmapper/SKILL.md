---
name: rlsmapper
description: Use when writing or reviewing Next.js or Supabase edge function code that reads or writes Supabase data, changes RLS policies, or uses the Supabase secret (service role) key. Gives the rules that keep RLS from being bypassed and runs rlsmapper to check the work.
---

# rlsmapper: keep Supabase RLS in force

Row level security only protects data when requests go through it. The secret key (service role) skips RLS completely, so every query made with it must do the checks RLS would have done.

## Rules for code you write

1. Use the publishable (anon) key with the user's session by default. Use the secret key only when a task truly needs to bypass RLS.
2. Before any query with the secret key, verify the caller with `supabase.auth.getUser()` or `supabase.auth.getClaims()` on a normal client, and stop with 401, `redirect()` or `throw` when there is no user.
3. Never use `getSession()` as the server-side check. It reads the cookie without verifying it.
4. Filter every secret-key query by the owner: `.eq("user_id", user.id)`. On insert, set the owner column from `user.id`.
5. Never take an owner or tenant id from `params`, `searchParams`, the request body, form data or server action arguments.
6. Keep the secret key in a server-only variable. Never prefix it with `NEXT_PUBLIC_`, never hard-code it, never import an admin client into a `"use client"` file.
7. An edge function with `verify_jwt = false` must check the caller itself: `getUser()` with the Authorization header, a webhook signature, or a secret header.
8. Webhooks verify their signature (for example `stripe.webhooks.constructEvent`) before touching data. Cron routes compare a secret header first.

## Rules for SQL you write

1. Every table in an exposed schema has `enable row level security`.
2. Every policy has a `TO` role. Write policies are never `using (true)`.
3. Never write `auth.uid() is null or ...`. Never read `user_metadata` in a policy; use `app_metadata`.
4. A `security definer` function sets `search_path = ''` and checks `auth.uid()` inside, or is not callable by `anon` and `authenticated`.
5. Views in exposed schemas use `with (security_invoker = true)`.
6. Storage policies check the owner or the user's folder.
7. If users can update their own row, limit the update grant to the columns they may change, never `role`, `plan` or `credits`.

## Check your work

Run this from the project root before you say the work is done:

```sh
npx rlsmapper scan
```

- Exit code 0: nothing blocking. Mention any medium findings.
- Exit code 1: fix every blocking finding in your own change, then run the scan again.
- Exit code 2: the scan could not run. Report the error; do not skip the check.

rlsmapper only detects; it never changes files. Don't silence a finding with `// rlsmapper-ignore` unless the user agrees, and always write the reason after a colon.
