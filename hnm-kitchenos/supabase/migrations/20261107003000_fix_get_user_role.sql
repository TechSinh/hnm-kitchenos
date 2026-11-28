create or replace function public.get_user_role(user_id uuid default auth.uid())
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select ur.role
      from public.user_roles ur
      where ur.id = coalesce(user_id, auth.uid())
    ),
    'VIEWER'
  )
$$;

grant execute on function public.get_user_role(uuid) to authenticated;
