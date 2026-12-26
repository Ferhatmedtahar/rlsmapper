create table public.profiles (id uuid primary key, name text, role text default 'user');
alter table public.profiles enable row level security;
create policy "edit own" on public.profiles for update to authenticated using ((select auth.uid()) = id);
revoke update on public.profiles from authenticated;
grant update (name) on public.profiles to authenticated;
