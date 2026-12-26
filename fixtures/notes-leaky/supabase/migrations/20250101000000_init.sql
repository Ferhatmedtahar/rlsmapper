create table public.notes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id),
  title text not null,
  body text,
  created_at timestamptz default now()
);
alter table public.notes enable row level security;

create policy "read own notes" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "edit own notes" on public.notes
  for update using (auth.uid() is null or auth.uid() = user_id);

create table public.profiles (
  id uuid primary key references auth.users (id),
  display_name text,
  role text default 'user'
);
alter table public.profiles enable row level security;

create policy "edit own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  event text
);
