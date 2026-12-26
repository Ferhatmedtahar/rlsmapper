create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create view public.recent_notes with (security_invoker = true) as select * from public.notes;
