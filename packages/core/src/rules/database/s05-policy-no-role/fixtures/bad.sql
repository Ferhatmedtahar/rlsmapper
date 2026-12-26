create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create policy "owner reads" on public.notes for select using ((select auth.uid()) = user_id);
