create table public.accounts (id uuid primary key, credits int);
alter table public.accounts enable row level security;
create function public.spend_credit() returns void
language sql security definer set search_path = '' as $$
  update public.accounts set credits = credits - 1 where id = auth.uid();
$$;
create function private_helper() returns trigger language plpgsql security definer set search_path = '' as $$ begin return new; end $$;
