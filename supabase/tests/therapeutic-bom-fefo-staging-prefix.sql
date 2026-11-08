-- Synthetic fixture only; run migrations and suffix in this transaction on staging.
begin;
do $$
begin
  if to_regclass('public.dishes') is not null
    or to_regclass('public.ingredients') is not null
    or to_regclass('public.inventory_batches') is not null
    or to_regclass('public.production_batches') is not null
    or to_regclass('public.hnm_therapeutic_orders') is not null
    or to_regclass('public.stock_exports') is not null
    or to_regprocedure('public.get_user_role(uuid)') is not null
    or exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001') then
    raise exception 'Fixture requires empty staging tables and an unused test user';
  end if;
end;
$$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
create function public.get_user_role(uuid) returns text language sql stable as $$
  select coalesce(nullif(current_setting('test.actor_role', true), ''), 'ADMIN')
$$;
create table public.dishes(id uuid primary key, dish_name text, name text, status text);
create table public.ingredients(
  ingredient_id uuid primary key, item_name varchar, unit varchar not null, stock_quantity numeric not null
);
create table public.inventory_batches(
  id uuid primary key, ingredient_id uuid references public.ingredients(ingredient_id),
  qty numeric not null, expiry_date date, received_at timestamptz, unit_cost numeric, warehouse varchar not null
);
create table public.stock_exports(
  id uuid primary key default gen_random_uuid(), export_code varchar(50) unique not null,
  export_date date not null, export_type varchar(50) not null, notes text, items jsonb not null,
  created_by uuid references auth.users(id), total_value numeric(14,2) not null default 0
);
create table public.production_batches(
  batch_id uuid primary key default gen_random_uuid(), dish_name varchar not null,
  target_qty numeric not null check (target_qty > 0),
  delivered_qty numeric not null default 0, status varchar not null default 'PENDING',
  batch_date date not null, created_at timestamptz not null default now(),
  constraint production_batches_status_check check (status in ('PENDING','PREPARING','PACKAGED','DELIVERED'))
);
create table public.hnm_therapeutic_orders(
  id uuid primary key, order_date date, meal_session varchar, diet_code varchar, status varchar
);
revoke insert, update, delete on public.ingredients, public.inventory_batches, public.stock_exports
  from public, anon, authenticated;
