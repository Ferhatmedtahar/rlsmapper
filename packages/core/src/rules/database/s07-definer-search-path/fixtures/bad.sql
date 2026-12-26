create function public.whoami() returns uuid language sql security definer as $$ select auth.uid() $$;
