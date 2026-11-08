-- Synthetic fixture only; run with the migration and suffix in one transaction on approved staging.
begin;
do $$
begin
  if to_regclass('public.ingredients') is not null
    or to_regclass('public.inventory_batches') is not null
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
  select coalesce(nullif(current_setting('test.actor_role', true), ''), 'CHEF')
$$;
create table public.ingredients (
  ingredient_id text primary key, stock_quantity numeric not null
);
create table public.inventory_batches (
  id uuid primary key, ingredient_id text references public.ingredients(ingredient_id),
  qty numeric not null, expiry_date date, received_at timestamptz, unit_cost numeric,
  warehouse varchar not null
);
create table public.stock_exports (
  id uuid primary key default gen_random_uuid(), export_code text unique not null,
  export_date date not null, export_type text not null, notes text, items jsonb not null,
  created_by uuid references auth.users(id), total_value numeric(14,2) not null default 0
);
insert into public.ingredients values
  ('10000000-0000-0000-0000-000000000001', 16),
  ('10000000-0000-0000-0000-000000000002', 1);
insert into public.inventory_batches values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 5, current_date - 1, now(), 10, 'B1'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 3, current_date + 1, now(), 10, 'B1'),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 7, current_date + 2, now(), 20, 'Hầm B1'),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 1, current_date + 1, now(), 10, 'B1'),
  ('30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000001', 1, current_date, now(), 10, 'T1');
