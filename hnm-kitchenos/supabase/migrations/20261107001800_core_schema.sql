create extension if not exists pgcrypto;

create table if not exists public.user_roles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'VIEWER'
    check (role in ('ADMIN', 'CHEF', 'CASHIER', 'WAREHOUSE', 'QA', 'VIEWER')),
  updated_at timestamptz not null default now()
);

create or replace function public.get_user_role(user_id uuid default auth.uid())
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select role from public.user_roles where id = user_id),
    'VIEWER'
  );
$$;

grant execute on function public.get_user_role(uuid) to authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  product_id uuid unique not null default gen_random_uuid(),
  name text,
  product_name text,
  sku text,
  price numeric(14,2) default 0,
  product_price numeric(14,2),
  category text,
  unit text not null default 'sp',
  stock_quantity numeric(14,3) default 0,
  expiry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products add column if not exists product_name text;
alter table public.products add column if not exists product_price numeric(14,2);
alter table public.products add column if not exists price numeric(14,2) default 0;
alter table public.products add column if not exists unit text default 'sp';
alter table public.products add column if not exists stock_quantity numeric(14,3) default 0;

create or replace function public.sync_product_names()
returns trigger language plpgsql as $$
begin
  if new.name is null or btrim(new.name) = '' then new.name := new.product_name; end if;
  if new.product_name is null or btrim(new.product_name) = '' then new.product_name := new.name; end if;
  if new.product_price is null then new.product_price := new.price; end if;
  if new.price is null then new.price := new.product_price; end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists sync_product_names on public.products;
create trigger sync_product_names before insert or update on public.products
for each row execute function public.sync_product_names();

create unique index if not exists products_name_unique on public.products (lower(btrim(coalesce(name, product_name))));
alter table public.products add column if not exists barcode text;

create table if not exists public.ingredients (
  ingredient_id text primary key,
  ingredient_code text unique,
  item_name text not null,
  ingredient_name text,
  standard_price numeric(14,2) default 0,
  import_price numeric(14,2),
  unit text not null default 'kg',
  unit_of_measure text,
  stock_quantity numeric(14,3) default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ingredients add column if not exists ingredient_name text;
alter table public.ingredients add column if not exists import_price numeric(14,2);
alter table public.ingredients add column if not exists unit_of_measure text;

create or replace function public.sync_ingredient_names()
returns trigger language plpgsql as $$
begin
  if new.ingredient_code is null then new.ingredient_code := new.ingredient_id; end if;
  if new.ingredient_name is null then new.ingredient_name := new.item_name; end if;
  if new.import_price is null then new.import_price := new.standard_price; end if;
  if new.unit_of_measure is null then new.unit_of_measure := new.unit; end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists sync_ingredient_names on public.ingredients;
create trigger sync_ingredient_names before insert or update on public.ingredients
for each row execute function public.sync_ingredient_names();

create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid unique not null default gen_random_uuid(),
  name text,
  dish_name text,
  standard_price numeric(14,2) default 0,
  cost_price numeric(14,2),
  category text,
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.dishes add column if not exists dish_name text;
alter table public.dishes add column if not exists cost_price numeric(14,2);

create or replace function public.sync_dish_names()
returns trigger language plpgsql as $$
begin
  if new.name is null then new.name := new.dish_name; end if;
  if new.dish_name is null then new.dish_name := new.name; end if;
  if new.cost_price is null then new.cost_price := new.standard_price; end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists sync_dish_names on public.dishes;
create trigger sync_dish_names before insert or update on public.dishes
for each row execute function public.sync_dish_names();

create table if not exists public.production_batches (
  batch_id uuid primary key default gen_random_uuid(),
  dish_name text not null,
  phase text check (phase in ('PHASE_1', 'PHASE_2')),
  target_qty numeric(14,2) not null check (target_qty > 0),
  delivered_qty numeric(14,2) not null default 0,
  quantity numeric(14,2),
  status text not null default 'PENDING',
  deadline time,
  batch_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.waste_records (
  id uuid primary key default gen_random_uuid(),
  item_type text not null,
  product_id uuid not null references public.products(product_id) on delete restrict,
  quantity numeric(14,3) not null check (quantity > 0),
  unit text not null default 'kg',
  reason_category text not null,
  estimated_loss_value numeric(14,2) default 0,
  record_date date not null default current_date,
  created_by uuid references auth.users(id),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.shifts (
  shift_id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  shift_date date not null,
  shift_type text not null check (shift_type in ('MORNING', 'AFTERNOON', 'EVENING')),
  created_at timestamptz not null default now(),
  unique (user_id, shift_date, shift_type)
);

alter table public.products enable row level security;
alter table public.ingredients enable row level security;
alter table public.dishes enable row level security;
alter table public.production_batches enable row level security;
alter table public.waste_records enable row level security;
alter table public.settings enable row level security;
alter table public.shifts enable row level security;
alter table public.user_roles enable row level security;

drop policy if exists "products_read_authenticated" on public.products;
create policy "products_read_authenticated" on public.products for select to authenticated using (true);
drop policy if exists "ingredients_read_authenticated" on public.ingredients;
create policy "ingredients_read_authenticated" on public.ingredients for select to authenticated using (true);
drop policy if exists "dishes_read_authenticated" on public.dishes;
create policy "dishes_read_authenticated" on public.dishes for select to authenticated using (true);

drop policy if exists "products_write_admin" on public.products;
create policy "products_write_admin" on public.products for all to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN')
with check (public.get_user_role(auth.uid()) = 'ADMIN');

drop policy if exists "ingredients_write_admin" on public.ingredients;
create policy "ingredients_write_admin" on public.ingredients for all to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN')
with check (public.get_user_role(auth.uid()) = 'ADMIN');

drop policy if exists "dishes_write_admin" on public.dishes;
create policy "dishes_write_admin" on public.dishes for all to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN')
with check (public.get_user_role(auth.uid()) = 'ADMIN');

drop policy if exists "operations_authenticated" on public.production_batches;
create policy "operations_authenticated" on public.production_batches for all to authenticated using (true) with check (true);
drop policy if exists "waste_authenticated" on public.waste_records;
create policy "waste_authenticated" on public.waste_records for all to authenticated using (true) with check (true);
drop policy if exists "settings_read_authenticated" on public.settings;
create policy "settings_read_authenticated" on public.settings for select to authenticated using (true);
drop policy if exists "settings_write_admin" on public.settings;
create policy "settings_write_admin" on public.settings for all to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN')
with check (public.get_user_role(auth.uid()) = 'ADMIN');
drop policy if exists "shifts_authenticated" on public.shifts;
create policy "shifts_authenticated" on public.shifts for all to authenticated using (true) with check (true);
drop policy if exists "user_roles_read_self" on public.user_roles;
create policy "user_roles_read_self" on public.user_roles for select to authenticated using (id = auth.uid());

grant usage on schema public to authenticated;
grant select on public.products, public.ingredients, public.dishes, public.production_batches, public.waste_records, public.settings, public.shifts to authenticated;
grant insert, update, delete on public.production_batches, public.waste_records, public.shifts to authenticated;
grant insert, update, delete on public.products, public.ingredients, public.dishes, public.settings to authenticated;
