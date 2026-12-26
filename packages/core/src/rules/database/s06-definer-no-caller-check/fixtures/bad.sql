create table public.accounts (id uuid primary key, credits int);
alter table public.accounts enable row level security;
create function public.add_credits(target uuid, amount int) returns void
language sql security definer set search_path = '' as $$
  update public.accounts set credits = credits + amount where id = target;
$$;
