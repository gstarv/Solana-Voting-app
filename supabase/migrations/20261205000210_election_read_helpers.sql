create or replace function public.current_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.current_platform_admin() from public;
grant execute on function public.current_platform_admin() to authenticated;
