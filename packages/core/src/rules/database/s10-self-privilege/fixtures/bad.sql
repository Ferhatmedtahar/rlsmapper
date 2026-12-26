create table public.profiles (id uuid primary key, name text, role text default 'user');
alter table public.profiles enable row level security;
create policy "edit own" on public.profiles for update to authenticated using ((select auth.uid()) = id);
