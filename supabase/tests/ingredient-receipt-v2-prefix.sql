begin;
do $$
begin
  if to_regclass('public.ingredients') is not null or to_regclass('public.inventory_batches') is not null
    or to_regprocedure('public.get_user_role(uuid)') is not null
    or exists (select 1 from auth.users where id='00000000-0000-0000-0000-000000000001') then
    raise exception 'Fixture requires empty staging tables and an unused test user';
  end if;
end;
$$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
create function public.get_user_role(uuid) returns text language sql stable as $$
  select coalesce(nullif(current_setting('test.actor_role',true),''),'WAREHOUSE')
$$;
create table public.ingredients(
  ingredient_id uuid primary key, item_name varchar not null, unit varchar not null, stock_quantity numeric
);
create table public.inventory_batches(
  id uuid primary key default gen_random_uuid(), ingredient_id uuid references public.ingredients(ingredient_id),
  name varchar not null, batch_code varchar(50), warehouse varchar not null, qty numeric not null,
  unit varchar not null, cost numeric not null, expiry_date date, unit_cost numeric(14,2), received_at timestamptz
);
insert into public.ingredients values ('10000000-0000-0000-0000-000000000001','Gạo','kg',10);
