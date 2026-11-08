-- Synthetic fixture only; the transaction must be rolled back on staging.
begin;
do $$
begin
  if to_regclass('public.dishes') is not null
    or to_regclass('public.production_batches') is not null
    or to_regclass('public.hnm_therapeutic_orders') is not null
    or to_regprocedure('public.get_user_role(uuid)') is not null
    or exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001') then
    raise exception 'Fixture requires empty staging tables and an unused test user';
  end if;
end;
$$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
create function public.get_user_role(uuid) returns text language sql stable as $$ select 'ADMIN'::text $$;
create table public.dishes(id uuid primary key, dish_name text, name text, status text);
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
