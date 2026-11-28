-- ============================================================================
-- Migration: 20261118000000_unified_conflict_remediation.sql
-- Project:   HNM-KitchenOS (Bệnh viện Bạch Mai Cơ sở 2 - Ninh Bình)
-- Purpose:   1. Harden RLS & revoke dangerous anon/public direct table writes
--            2. Unify role alias resolution (EN + VN roles) without locking out users
--            3. Backfill & auto-sync hnm_ingredients (398 rows) <-> ingredients
--            4. Standardize inventory/production RPCs with soft-warning mode
--            5. Remove hardcoded P&L estimates in fn_close_daily_pl
--            6. Enforce shifts.staff_id NOT NULL (verified 0 orphan rows in DB)
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. UNIFIED ROLE NORMALIZER (EN + VN ALIASES)
-- ----------------------------------------------------------------------------
create or replace function public.normalize_hnm_role(p_role text)
returns text
language sql
immutable
as $$
  select case upper(btrim(coalesce(p_role, 'VIEWER')))
    when 'QUẢN TRỊ VIÊN' then 'ADMIN'
    when 'ADMIN' then 'ADMIN'
    when 'CHUTICH' then 'MANAGER'
    when 'MANAGER' then 'MANAGER'
    when 'KETOAN' then 'FINANCE'
    when 'ACCOUNTANT' then 'FINANCE'
    when 'FINANCE' then 'FINANCE'
    when 'KHO' then 'WAREHOUSE'
    when 'WAREHOUSE' then 'WAREHOUSE'
    when 'BEP' then 'CHEF'
    when 'CHEF' then 'CHEF'
    when 'THUNGAN' then 'CASHIER'
    when 'CASHIER' then 'CASHIER'
    when 'QA' then 'QA'
    when 'COURIER' then 'COURIER'
    when 'STAFF' then 'STAFF'
    else 'VIEWER'
  end;
$$;

create or replace function public.current_user_has_role(p_allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.id = auth.uid()
      and public.normalize_hnm_role(ur.role) = any (
        select public.normalize_hnm_role(r) from unnest(p_allowed_roles) as r
      )
  );
$$;

grant execute on function public.normalize_hnm_role(text) to authenticated, service_role;
grant execute on function public.current_user_has_role(text[]) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. BACKFILL & SYNC hnm_ingredients (398 ROWS) <-> ingredients
-- ----------------------------------------------------------------------------
insert into public.ingredients (
  ingredient_id,
  ingredient_code,
  item_name,
  ingredient_name,
  standard_price,
  import_price,
  unit,
  unit_of_measure,
  stock_quantity,
  category,
  category_large,
  category_small,
  storage_type,
  min_stock_level,
  initial_stock,
  specification,
  recovery_rate,
  waste_rate,
  created_at,
  updated_at
)
select
  h.ingredient_id::text,
  h.ingredient_id::text,
  h.item_name::text,
  h.item_name::text,
  coalesce(h.standard_price, 0),
  coalesce(h.standard_price, 0),
  coalesce(nullif(btrim(h.unit::text), ''), 'kg'),
  coalesce(nullif(btrim(h.unit::text), ''), 'kg'),
  coalesce(h.stock_quantity, 0),
  h.category,
  h.category_large::text,
  h.category_small::text,
  h.storage_type,
  h.min_stock_level,
  h.initial_stock,
  h.specification::text,
  h.recovery_rate,
  h.waste_rate,
  coalesce(h.created_at, now()),
  coalesce(h.updated_at, now())
from public.hnm_ingredients h
on conflict (ingredient_id) do update set
  item_name = excluded.item_name,
  ingredient_name = excluded.ingredient_name,
  standard_price = coalesce(excluded.standard_price, public.ingredients.standard_price),
  unit = excluded.unit,
  unit_of_measure = excluded.unit_of_measure,
  stock_quantity = case
    when coalesce(public.ingredients.stock_quantity, 0) = 0 then excluded.stock_quantity
    else public.ingredients.stock_quantity
  end,
  category = coalesce(excluded.category, public.ingredients.category),
  category_large = coalesce(excluded.category_large, public.ingredients.category_large),
  category_small = coalesce(excluded.category_small, public.ingredients.category_small),
  storage_type = coalesce(excluded.storage_type, public.ingredients.storage_type),
  min_stock_level = coalesce(excluded.min_stock_level, public.ingredients.min_stock_level),
  specification = coalesce(excluded.specification, public.ingredients.specification),
  recovery_rate = coalesce(excluded.recovery_rate, public.ingredients.recovery_rate),
  waste_rate = coalesce(excluded.waste_rate, public.ingredients.waste_rate),
  updated_at = now();

create or replace function public.fn_sync_hnm_ingredients_to_ingredients()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  insert into public.ingredients (
    ingredient_id, ingredient_code, item_name, ingredient_name,
    standard_price, import_price, unit, unit_of_measure,
    stock_quantity, category, category_large, category_small,
    storage_type, min_stock_level, initial_stock, specification,
    recovery_rate, waste_rate, created_at, updated_at
  )
  values (
    new.ingredient_id::text, new.ingredient_id::text, new.item_name::text, new.item_name::text,
    coalesce(new.standard_price, 0), coalesce(new.standard_price, 0),
    coalesce(nullif(btrim(new.unit::text), ''), 'kg'),
    coalesce(nullif(btrim(new.unit::text), ''), 'kg'),
    coalesce(new.stock_quantity, 0), new.category, new.category_large::text, new.category_small::text,
    new.storage_type, new.min_stock_level, new.initial_stock, new.specification::text,
    new.recovery_rate, new.waste_rate, coalesce(new.created_at, now()), now()
  )
  on conflict (ingredient_id) do update set
    item_name = excluded.item_name,
    ingredient_name = excluded.ingredient_name,
    standard_price = excluded.standard_price,
    unit = excluded.unit,
    unit_of_measure = excluded.unit_of_measure,
    stock_quantity = excluded.stock_quantity,
    category = excluded.category,
    category_large = excluded.category_large,
    category_small = excluded.category_small,
    storage_type = excluded.storage_type,
    min_stock_level = excluded.min_stock_level,
    specification = excluded.specification,
    recovery_rate = excluded.recovery_rate,
    waste_rate = excluded.waste_rate,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists trg_sync_hnm_ingredients_to_ingredients on public.hnm_ingredients;
create trigger trg_sync_hnm_ingredients_to_ingredients
after insert or update on public.hnm_ingredients
for each row execute function public.fn_sync_hnm_ingredients_to_ingredients();

create or replace function public.fn_sync_ingredients_stock_to_hnm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  update public.hnm_ingredients
  set stock_quantity = new.stock_quantity,
      updated_at = now()
  where ingredient_id::text = new.ingredient_id::text
    and coalesce(stock_quantity, 0) is distinct from coalesce(new.stock_quantity, 0);

  return new;
end;
$$;

drop trigger if exists trg_sync_ingredients_stock_to_hnm on public.ingredients;
create trigger trg_sync_ingredients_stock_to_hnm
after update of stock_quantity on public.ingredients
for each row execute function public.fn_sync_ingredients_stock_to_hnm();

-- ----------------------------------------------------------------------------
-- 3. SHIFTS ORPHAN GUARD (VERIFIED 0 NULL ROWS IN AUDIT)
-- ----------------------------------------------------------------------------
alter table public.shifts
  alter column staff_id set not null;

-- ----------------------------------------------------------------------------
-- 4. SOFT-ALERT CONFIGURATION & STANDARDIZED INVENTORY / PRODUCTION RPCS
-- ----------------------------------------------------------------------------
insert into public.system_settings (key, value, description)
values (
  'soft_alert_mode',
  'true',
  'Che do canh bao mem (true: ghi nhan canh bao mem thay vi chan cung luong van hanh ca truc)'
)
on conflict (key) do nothing;

create or replace function public.is_soft_alert_mode()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select lower(btrim(value)) in ('true', '1', 'yes', 'on')
     from public.system_settings
     where key = 'soft_alert_mode'
     limit 1),
    true
  );
$$;

create or replace function public.fn_receive_ingredient_batch(
  p_ingredient_id text,
  p_batch_code text,
  p_quantity numeric,
  p_expiry_date date,
  p_unit_cost numeric,
  p_received_at timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_id uuid;
  v_clean_ing_id text := btrim(coalesce(p_ingredient_id, ''));
  v_clean_batch text := btrim(coalesce(p_batch_code, ''));
begin
  if auth.uid() is null or not public.current_user_has_role(array['ADMIN', 'MANAGER', 'WAREHOUSE', 'KHO']) then
    raise exception 'Khong co quyen nhap lo nguyen lieu (yeu cau vai tro KHO / WAREHOUSE / ADMIN)';
  end if;

  if v_clean_ing_id = '' then
    raise exception 'Ma nguyen lieu khong duoc de trong';
  end if;

  if coalesce(p_quantity, 0) <= 0 then
    raise exception 'So luong nhap phai lon hon 0';
  end if;

  -- Ensure ingredient exists in public.ingredients (sync from hnm_ingredients if needed)
  if not exists (select 1 from public.ingredients where ingredient_id = v_clean_ing_id) then
    insert into public.ingredients (
      ingredient_id, ingredient_code, item_name, ingredient_name,
      standard_price, import_price, unit, unit_of_measure, stock_quantity
    )
    select
      h.ingredient_id::text, h.ingredient_id::text, h.item_name::text, h.item_name::text,
      coalesce(h.standard_price, p_unit_cost, 0), coalesce(p_unit_cost, h.standard_price, 0),
      coalesce(nullif(btrim(h.unit::text), ''), 'kg'),
      coalesce(nullif(btrim(h.unit::text), ''), 'kg'),
      coalesce(h.stock_quantity, 0)
    from public.hnm_ingredients h
    where h.ingredient_id::text = v_clean_ing_id
    on conflict (ingredient_id) do nothing;
  end if;

  if not exists (select 1 from public.ingredients where ingredient_id = v_clean_ing_id) then
    raise exception 'Khong tim thay nguyen lieu ma % trong danh muc', v_clean_ing_id;
  end if;

  if v_clean_batch = '' then
    v_clean_batch := 'LOT-' || to_char(coalesce(p_received_at, now()), 'YYYYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 6);
  end if;

  insert into public.inventory_batches (
    batch_code,
    ingredient_id,
    qty,
    expiry_date,
    unit_cost,
    received_at
  )
  values (
    v_clean_batch,
    v_clean_ing_id,
    p_quantity,
    p_expiry_date,
    coalesce(p_unit_cost, 0),
    coalesce(p_received_at, now())
  )
  on conflict (batch_code) do update set
    qty = public.inventory_batches.qty + excluded.qty,
    expiry_date = coalesce(excluded.expiry_date, public.inventory_batches.expiry_date),
    unit_cost = coalesce(excluded.unit_cost, public.inventory_batches.unit_cost),
    received_at = least(public.inventory_batches.received_at, excluded.received_at)
  returning id into v_batch_id;

  update public.ingredients
  set stock_quantity = coalesce(stock_quantity, 0) + p_quantity,
      import_price = coalesce(nullif(p_unit_cost, 0), import_price),
      updated_at = now()
  where ingredient_id = v_clean_ing_id;

  return v_batch_id;
end;
$$;

create or replace function public.fn_process_export(
  p_export_code text,
  p_export_date date,
  p_export_type text,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_export_id uuid;
  v_item jsonb;
  v_ing_id text;
  v_req_qty numeric;
  v_remaining numeric;
  v_take numeric;
  v_total_value numeric := 0;
  v_batch record;
  v_soft_mode boolean := public.is_soft_alert_mode();
  v_soft_notes text := '';
  v_code text := btrim(coalesce(p_export_code, ''));
begin
  if auth.uid() is null or not public.current_user_has_role(array['ADMIN', 'MANAGER', 'WAREHOUSE', 'KHO', 'CHEF', 'BEP']) then
    raise exception 'Khong co quyen xuat kho (yeu cau vai tro KHO / BEP / ADMIN)';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Danh sach vat tu xuat kho khong hop le';
  end if;

  if v_code = '' then
    v_code := 'PX-' || to_char(now(), 'YYYYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 4);
  end if;

  insert into public.stock_exports (
    export_code,
    export_date,
    export_type,
    notes,
    items,
    created_by,
    total_value
  )
  values (
    v_code,
    coalesce(p_export_date, current_date),
    coalesce(nullif(btrim(p_export_type), ''), 'PRODUCTION'),
    p_notes,
    p_items,
    auth.uid(),
    0
  )
  returning id into v_export_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_ing_id := btrim(coalesce(v_item->>'ingredient_id', ''));
    v_req_qty := coalesce((v_item->>'quantity')::numeric, (v_item->>'qty')::numeric, 0);

    if v_ing_id = '' or v_req_qty <= 0 then
      continue;
    end if;

    v_remaining := v_req_qty;

    for v_batch in
      select id, qty, coalesce(unit_cost, 0) as unit_cost, expiry_date
      from public.inventory_batches
      where ingredient_id = v_ing_id
        and qty > 0
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;

      v_take := least(v_batch.qty, v_remaining);

      update public.inventory_batches
      set qty = qty - v_take
      where id = v_batch.id;

      v_total_value := v_total_value + (v_take * v_batch.unit_cost);
      v_remaining := v_remaining - v_take;
    end loop;

    if v_remaining > 0 then
      if v_soft_mode then
        v_soft_notes := v_soft_notes || format('[WARN_SOFT: Thieu %s don vi ton lo FEFO cho ma %s] ', v_remaining, v_ing_id);
      else
        raise exception 'Ton kho FEFO khong du cho nguyen lieu % (thieu %)', v_ing_id, v_remaining;
      end if;
    end if;

    update public.ingredients
    set stock_quantity = greatest(0, coalesce(stock_quantity, 0) - v_req_qty),
        updated_at = now()
    where ingredient_id = v_ing_id;
  end loop;

  update public.stock_exports
  set total_value = round(v_total_value, 2),
      notes = nullif(btrim(coalesce(p_notes, '') || ' ' || v_soft_notes), '')
  where id = v_export_id;

  return v_export_id;
end;
$$;

create or replace function public.fn_start_production(
  p_batch_id uuid,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_export_id uuid;
  v_total_cost numeric := 0;
begin
  if auth.uid() is null or not public.current_user_has_role(array['ADMIN', 'MANAGER', 'CHEF', 'BEP', 'WAREHOUSE', 'KHO']) then
    raise exception 'Khong co quyen bat dau me che bien (yeu cau vai tro BEP / KHO / ADMIN)';
  end if;

  if not exists (select 1 from public.production_batches where batch_id = p_batch_id) then
    raise exception 'Khong tim thay me che bien %', p_batch_id;
  end if;

  if p_items is not null and jsonb_typeof(p_items) = 'array' and jsonb_array_length(p_items) > 0 then
    v_export_id := public.fn_process_export(
      'PROD-' || substr(p_batch_id::text, 1, 8) || '-' || to_char(now(), 'HH24MISS'),
      current_date,
      'PRODUCTION',
      'Xuat nguyen lieu cho me ' || p_batch_id::text,
      p_items
    );

    select coalesce(total_value, 0)
      into v_total_cost
    from public.stock_exports
    where id = v_export_id;
  end if;

  update public.production_batches
  set status = case when status = 'PENDING' then 'PREPARING' else status end,
      estimated_cost = case when v_total_cost > 0 then v_total_cost else estimated_cost end,
      updated_at = now()
  where batch_id = p_batch_id;

  return p_batch_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. TRANSPARENT DAILY P&L (NO HARDCODED ESTIMATES)
-- ----------------------------------------------------------------------------
create or replace function public.fn_close_daily_pl(p_date date)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_date date := coalesce(p_date, current_date);
  v_pos_rev numeric := 0;
  v_clinical_rev numeric := 0;
  v_net_revenue numeric := 0;
  v_food_cost numeric := 0;
  v_labor_cost numeric := 0;
  v_operating_cost numeric := 0;
  v_has_operating_entry boolean := false;
  v_has_stock_export boolean := false;
  v_gross_profit numeric := 0;
  v_net_profit numeric := 0;
begin
  if auth.uid() is null or not public.current_user_has_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN']) then
    raise exception 'Khong co quyen chot bao cao P&L (yeu cau vai tro KE TOAN / QUAN LY)';
  end if;

  select coalesce(sum(amount_collected), 0)
    into v_pos_rev
  from public.sales_transactions
  where created_at::date = v_target_date
    and status = 'COMPLETED';

  select coalesce(sum(coalesce(total_price, coalesce(unit_price, 0) * coalesce(quantity, 1))), 0)
    into v_clinical_rev
  from public.hnm_therapeutic_orders
  where order_date = v_target_date
    and coalesce(status, '') not in ('CANCELLED', 'VOID');

  v_net_revenue := v_pos_rev + v_clinical_rev;

  select coalesce(sum(total_value), 0), count(*) > 0
    into v_food_cost, v_has_stock_export
  from public.stock_exports
  where export_date = v_target_date;

  if to_regclass('public.daily_operating_costs') is not null then
    execute $q$
      select coalesce(sum(amount), 0), count(*) > 0
      from public.daily_operating_costs
      where cost_date = $1
    $q$
    into v_operating_cost, v_has_operating_entry
    using v_target_date;
  end if;

  v_gross_profit := v_net_revenue - v_food_cost;
  v_net_profit := v_gross_profit - v_labor_cost - v_operating_cost;

  return json_build_object(
    'report_date', v_target_date,
    'pos_revenue', round(v_pos_rev, 2),
    'clinical_revenue', round(v_clinical_rev, 2),
    'net_revenue', round(v_net_revenue, 2),
    'food_cost', round(v_food_cost, 2),
    'labor_cost', round(v_labor_cost, 2),
    'operating_cost', round(v_operating_cost, 2),
    'gross_profit', round(v_gross_profit, 2),
    'net_profit', round(v_net_profit, 2),
    'is_estimated', false,
    'has_stock_export_entry', v_has_stock_export,
    'has_operating_cost_entry', v_has_operating_entry
  );
end;
$$;

revoke execute on function public.fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamptz) from public;
revoke execute on function public.fn_process_export(text, date, text, text, jsonb) from public;
revoke execute on function public.fn_start_production(uuid, jsonb) from public;
revoke execute on function public.fn_close_daily_pl(date) from public;

grant execute on function public.fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamptz) to authenticated, service_role;
grant execute on function public.fn_process_export(text, date, text, text, jsonb) to authenticated, service_role;
grant execute on function public.fn_start_production(uuid, jsonb) to authenticated, service_role;
grant execute on function public.fn_close_daily_pl(date) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 6. REVOKE DIRECT ANON WRITES & CLEAN UP OVER-PERMISSIVE RLS POLICIES
-- ----------------------------------------------------------------------------
revoke insert, update, delete on all tables in schema public from anon;

-- Protect immutable audit logs from client UPDATE/DELETE
do $$
declare
  v_audit_tbl text;
begin
  foreach v_audit_tbl in array array[
    'audit_logs', 'audit_logs_default', 'hnm_audit_logs',
    'hnm_stocktake_audit_logs', 'hnm_station_audit_logs'
  ]
  loop
    if to_regclass('public.' || v_audit_tbl) is not null then
      execute format('revoke update, delete on table public.%I from authenticated;', v_audit_tbl);
    end if;
  end loop;
end;
$$;

-- Drop dangerous public/anon write policies & broad "Allow auth" policies on sensitive tables
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and (
        -- Any policy allowing public/anon to write
        (('public' = any(roles) or 'anon' = any(roles)) and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE'))
        -- Broad catch-all policies on critical domain tables
        or (
          tablename in (
            'user_roles', 'system_settings', 'settings',
            'audit_logs', 'hnm_audit_logs',
            'contracts', 'hnm_contracts', 'hnm_contract_addenda',
            'purchase_orders', 'hnm_purchase_orders', 'hnm_po_items',
            'supplier_payments', 'hnm_supplier_payments', 'supplier_debt_payments',
            'hnm_hospital_invoices', 'hnm_hospital_payments',
            'payrolls', 'hnm_payroll', 'hnm_payrolls',
            'ingredients', 'hnm_ingredients',
            'inventory_batches', 'hnm_inventory_batches',
            'stock_exports', 'hnm_stock_issues', 'hnm_stock_receipts',
            'production_batches', 'hnm_production_batches',
            'hnm_therapeutic_orders', 'hnm_handover_slips',
            'sales_transactions', 'hnm_pos_orders',
            'shifts', 'work_shifts', 'employees', 'staff', 'hnm_staffs', 'hnm_staff_profiles'
          )
          and policyname in (
            'Allow all', 'Allow auth', 'Allow all for auth', 'Allow all for authenticated',
            'allow_all_authenticated', 'authenticated_write', 'operations_authenticated',
            'shifts_authenticated', 'stock_exports_authenticated', 'inventory_batches_authenticated',
            'auth_rw_audit_logs', 'auth_rw_inventory_batches', 'auth_rw_production_batches',
            'auth_rw_products', 'auth_rw_staff',
            'Allow all on contracts', 'Allow all on departments', 'Allow all on employees',
            'Allow all on employee_skills', 'Allow all on kpi_evaluations',
            'Allow all on monthly_schedules', 'Allow all on overtime_requests',
            'Allow all on skills', 'Allow all on timekeeping_logs',
            'Allow all on violations', 'Allow all on work_shifts',
            'Allow all for test',
            'kiosk_anon_insert_hnm_therapeutic_orders', 'kiosk_anon_update_hnm_therapeutic_orders',
            'kiosk_anon_insert_hnm_leftover_meals', 'kiosk_anon_update_hnm_leftover_meals',
            'kiosk_anon_insert_hnm_meal_adjustments', 'kiosk_anon_update_hnm_meal_adjustments',
            'allow_write_handover_slips_for_kiosk', 'allow_update_handover_slips_for_kiosk',
            'Allow write hnm_batch_ingredients', 'Allow write hnm_diet_bom_items',
            'Allow insert hnm_ingredient_requisitions', 'Allow update hnm_ingredient_requisitions',
            'Allow insert hnm_meal_samples', 'Allow update hnm_meal_samples'
          )
        )
      )
  loop
    execute format('drop policy if exists %I on %I.%I;', r.policyname, r.schemaname, r.tablename);
  end loop;
end;
$$;

-- Re-allow anonymous public CSAT survey submission ONLY on hnm_surveys
do $$
begin
  if to_regclass('public.hnm_surveys') is not null then
    grant insert on table public.hnm_surveys to anon;
    drop policy if exists "Allow public insert survey" on public.hnm_surveys;
    create policy "Allow public insert survey"
      on public.hnm_surveys
      for insert
      to anon, authenticated
      with check (true);
  end if;
end;
$$;

-- Apply clean role-scoped policies for authenticated users
do $$
declare
  v_tbl text;
  v_kitchen_tables text[] := array[
    'production_batches', 'hnm_production_batches',
    'hnm_therapeutic_orders', 'hnm_handover_slips',
    'hnm_leftover_meals', 'hnm_meal_adjustments',
    'hnm_batch_ingredients', 'hnm_diet_bom_items',
    'dishes', 'hnm_dishes'
  ];
  v_warehouse_tables text[] := array[
    'ingredients', 'hnm_ingredients',
    'inventory_batches', 'hnm_inventory_batches',
    'stock_exports', 'hnm_stock_issues', 'hnm_stock_receipts',
    'hnm_ingredient_requisitions', 'products'
  ];
  v_finance_tables text[] := array[
    'contracts', 'hnm_contracts', 'hnm_contract_addenda',
    'purchase_orders', 'hnm_purchase_orders', 'hnm_po_items',
    'supplier_payments', 'hnm_supplier_payments', 'supplier_debt_payments',
    'hnm_hospital_invoices', 'hnm_hospital_payments',
    'payrolls', 'hnm_payroll', 'hnm_payrolls'
  ];
  v_hr_tables text[] := array[
    'shifts', 'work_shifts', 'employees', 'staff',
    'hnm_staffs', 'hnm_staff_profiles',
    'overtime_requests', 'timekeeping_logs', 'monthly_schedules'
  ];
  v_pos_tables text[] := array[
    'sales_transactions', 'hnm_pos_orders'
  ];
begin
  -- Kitchen & Clinical operations
  foreach v_tbl in array v_kitchen_tables loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_tbl);
      execute format('drop policy if exists "rbac_kitchen_read" on public.%I;', v_tbl);
      execute format('create policy "rbac_kitchen_read" on public.%I for select to authenticated using (true);', v_tbl);
      execute format('drop policy if exists "rbac_kitchen_write" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_kitchen_write" on public.%I
        for all to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','CHEF','BEP','QA','COURIER']))
        with check (public.current_user_has_role(array['ADMIN','MANAGER','CHEF','BEP','QA','COURIER']));
      $p$, v_tbl);
    end if;
  end loop;

  -- Warehouse & Inventory operations
  foreach v_tbl in array v_warehouse_tables loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_tbl);
      execute format('drop policy if exists "rbac_warehouse_read" on public.%I;', v_tbl);
      execute format('create policy "rbac_warehouse_read" on public.%I for select to authenticated using (true);', v_tbl);
      execute format('drop policy if exists "rbac_warehouse_write" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_warehouse_write" on public.%I
        for all to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','WAREHOUSE','KHO','CHEF','BEP','FINANCE','KETOAN']))
        with check (public.current_user_has_role(array['ADMIN','MANAGER','WAREHOUSE','KHO','CHEF','BEP','FINANCE','KETOAN']));
      $p$, v_tbl);
    end if;
  end loop;

  -- Finance, Contracts, Payables & Payroll
  foreach v_tbl in array v_finance_tables loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_tbl);
      execute format('drop policy if exists "rbac_finance_read" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_finance_read" on public.%I
        for select to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','FINANCE','KETOAN','WAREHOUSE','KHO']));
      $p$, v_tbl);
      execute format('drop policy if exists "rbac_finance_write" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_finance_write" on public.%I
        for all to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','FINANCE','KETOAN']))
        with check (public.current_user_has_role(array['ADMIN','MANAGER','FINANCE','KETOAN']));
      $p$, v_tbl);
    end if;
  end loop;

  -- HR, Shifts & Attendance
  foreach v_tbl in array v_hr_tables loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_tbl);
      execute format('drop policy if exists "rbac_hr_read" on public.%I;', v_tbl);
      execute format('create policy "rbac_hr_read" on public.%I for select to authenticated using (true);', v_tbl);
      execute format('drop policy if exists "rbac_hr_write" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_hr_write" on public.%I
        for all to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','FINANCE','KETOAN','CHEF','BEP']))
        with check (public.current_user_has_role(array['ADMIN','MANAGER','FINANCE','KETOAN','CHEF','BEP']));
      $p$, v_tbl);
    end if;
  end loop;

  -- POS & Canteen Transactions
  foreach v_tbl in array v_pos_tables loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_tbl);
      execute format('drop policy if exists "rbac_pos_read" on public.%I;', v_tbl);
      execute format('create policy "rbac_pos_read" on public.%I for select to authenticated using (true);', v_tbl);
      execute format('drop policy if exists "rbac_pos_write" on public.%I;', v_tbl);
      execute format($p$
        create policy "rbac_pos_write" on public.%I
        for all to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','CASHIER','THUNGAN','FINANCE','KETOAN']))
        with check (public.current_user_has_role(array['ADMIN','MANAGER','CASHIER','THUNGAN','FINANCE','KETOAN']));
      $p$, v_tbl);
    end if;
  end loop;
end;
$$;

-- Audit log read-only for supervisory roles, insert-only for authenticated
do $$
declare
  v_audit_tbl text;
begin
  foreach v_audit_tbl in array array['audit_logs', 'hnm_audit_logs'] loop
    if to_regclass('public.' || v_audit_tbl) is not null then
      execute format('alter table public.%I enable row level security;', v_audit_tbl);
      execute format('drop policy if exists "rbac_audit_read" on public.%I;', v_audit_tbl);
      execute format($p$
        create policy "rbac_audit_read" on public.%I
        for select to authenticated
        using (public.current_user_has_role(array['ADMIN','MANAGER','QA','FINANCE','KETOAN