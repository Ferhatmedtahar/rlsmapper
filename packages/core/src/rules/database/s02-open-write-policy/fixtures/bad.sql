create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create policy "anyone can edit" on public.notes for update to authenticated using (true);
