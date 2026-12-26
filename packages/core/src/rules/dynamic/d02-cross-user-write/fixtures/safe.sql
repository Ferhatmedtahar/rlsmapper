create table public.notes (id bigint generated always as identity primary key, user_id uuid not null references auth.users (id), title text not null);
alter table public.notes enable row level security;
create policy "read own" on public.notes for select to authenticated using ((select auth.uid()) = user_id);
create policy "edit own" on public.notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.notes for delete to authenticated using ((select auth.uid()) = user_id);
