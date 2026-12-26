create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create policy "edit" on public.notes for update to authenticated using (auth.uid() is not null and auth.uid() = user_id);
