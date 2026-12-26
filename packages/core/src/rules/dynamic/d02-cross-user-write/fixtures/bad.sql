create table public.notes (id bigint generated always as identity primary key, user_id uuid not null references auth.users (id), title text not null);
alter table public.notes enable row level security;
create policy "read all" on public.notes for select to authenticated using (true);
create policy "edit any" on public.notes for update to authenticated using (true);
create policy "insert own" on public.notes for insert to authenticated with check ((select auth.uid()) = user_id);
