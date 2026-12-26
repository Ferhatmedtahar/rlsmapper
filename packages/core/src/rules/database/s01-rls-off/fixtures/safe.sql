create schema private;
create table public.notes (id bigint primary key, user_id uuid, body text);
alter table public.notes enable row level security;
create table private.audit (id bigint primary key);
