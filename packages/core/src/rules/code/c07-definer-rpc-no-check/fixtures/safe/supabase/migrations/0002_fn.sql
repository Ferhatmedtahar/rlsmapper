create table public.accounts (id uuid primary key, credits int);
create function public.reset_all_credits() returns void language sql security definer set search_path = '' as $$ update public.accounts set credits = 0 $$;
