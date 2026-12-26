create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create policy "anyone can read" on public.notes for select to anon using (true);
create policy "owner edits" on public.notes for update to authenticated using ((select auth.uid()) = user_id);
