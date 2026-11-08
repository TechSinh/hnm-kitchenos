-- Synthetic fixture only. Must be followed by the BOM migrations and suffix in one transaction.
begin;

do $$
begin
  if to_regclass('public.dishes') is not null
    or to_regclass('public.ingredients') is not null
    or to_regclass('public.dish_bom_versions') is not null
    or to_regprocedure('public.get_user_role(uuid)') is not null
    or exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001') then
    raise exception 'Fixture requires an empty staging schema and unused test user';
  end if;
end;
$$;

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
create function public.get_user_role(uuid) returns text language sql stable as $$
  select coalesce(nullif(current_setting('test.actor_role', true), ''), 'CHEF')
$$;
create table public.dishes(id uuid primary key, dish_name text, name text);
create table public.ingredients(ingredient_id text primary key, item_name text, unit varchar not null);
insert into public.dishes values ('10000000-0000-0000-0000-000000000001', 'Món thử', 'Món thử');
insert into public.ingredients values
  ('30000000-0000-0000-0000-000000000001', 'Gạo thử', 'kg'),
  ('30000000-0000-0000-0000-000000000002', 'Ẩn thử', 'kg');
