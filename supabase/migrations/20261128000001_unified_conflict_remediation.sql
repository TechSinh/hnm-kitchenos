-- ============================================================================
-- File: supabase/migrations/20261128000001_unified_conflict_remediation.sql
-- Muc tieu: Xu ly tron goi 4 nhom xung dot tren chuoi 85 migration HNM-KitchenOS
--            dua tren ket qua doi chieu thuc te audit_snapshot (2026-11-28)
-- Nguyen tac:
--   1. Giu nguyen cac role dang hoat dong (ADMIN, MANAGER, QA, BEP/CHEF, KHO/WAREHOUSE,
--      KETOAN/FINANCE, CASHIER, COURIER, VIEWER) va luong Kiosk anon hien huu.
--   2. Thu hoi quyen ghi truc tiep (INSERT/UPDATE/DELETE) qua rong tren cac bang
--      quan tri, tai chinh, nhan su, kho ke toan, audit log; ep di qua RPC.
--   3. Dong bo 398 nguyen lieu tu hnm_ingredients -> ingredients, go FK tro vao
--      bang luu tru zz_archived_purchase_orders_20261116, khoa shifts.staff_id NOT NULL.
--   4. Loai bo hang so P&L gan cung (5.000.000 / 1.850.000 / 49%) trong fn_close_daily_pl,
--      chuyen sang doc chi phi thuc te tu daily_operating_costs + co canh bao thieu du lieu.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- PHAN 1: CHUAN HOA HAM KIEM TRA VAI TRO (HO TRO CA MA TIENG ANH & TIENG VIET)
-- ----------------------------------------------------------------------------
create or replace function public.get_user_role(user_id uuid default auth.uid())
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select upper(btrim(ur.role))
      from public.user_roles ur
      where ur.id = coalesce(user_id, auth.uid())
    ),
    'VIEWER'
  );
$$;

create or replace function public.has_any_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and public.get_user_role(auth.uid()) = any(allowed_roles);
$$;

revoke all on function public.get_user_role(uuid) from public;
grant execute on function public.get_user_role(uuid) to authenticated;

revoke all on function public.has_any_role(text[]) from public;
grant execute on function public.has_any_role(text[]) to authenticated;

-- ----------------------------------------------------------------------------
-- PHAN 2: THU HOI QUYEN GHI TRUC TIEP QUA RONG CUA ANON & AUTHENTICATED
-- ----------------------------------------------------------------------------
do $$
declare
  v_table text;
  v_restricted_tables text[] := array[
    -- Phan quyen & Tai khoan & Nhan su & Hop dong
    'user_roles', 'role_permissions', 'users', 'staff', 'employees',
    'employee_skills', 'employment_contracts', 'contracts',
    'confidential_supplier_contracts', 'departments', 'skills',
    'monthly_schedules', 'work_shifts', 'shifts', 'timekeeping_logs',
    'overtime_requests', 'violations', 'kpi_evaluations',
    'hnm_kitchen_staff_accounts', 'hnm_employees', 'hnm_staffs',
    'hnm_staff_profiles', 'hnm_shift_schedules', 'hnm_skill_matrix',
    'hnm_attendance', 'hnm_attendance_locks', 'hnm_attendance_logs',
    'hnm_overtime_requests', 'hnm_disciplinary_actions', 'hnm_violations',
    'hnm_kpi_definitions', 'hnm_kpi_employee_scores', 'hnm_kpi_incidents',
    'hnm_kpi_periods', 'hnm_kpi_sla_evaluations', 'hnm_recruitment_campaigns',
    'hnm_candidates', 'hnm_salary_scales',
    -- Tai chinh, Quy, Cong no, Luong, Khoa so ke toan
    'accounting_locks', 'accounting_periods', 'daily_operating_costs',
    'payrolls', 'hnm_payroll', 'hnm_payrolls',
    'hnm_bonus_payouts', 'hnm_bonus_fund_audit', 'hnm_surplus_fund_proposals',
    'hnm_hospital_invoices', 'hnm_hospital_payments',
    'supplier_debts', 'supplier_debt_payments', 'supplier_payables',
    'supplier_payments', 'supplier_prices', 'supplier_price_history', 'suppliers',
    'hnm_supplier_payments', 'hnm_supplier_price_positions', 'hnm_suppliers',
    'hnm_supplier_assessments', 'hnm_supplier_documents', 'hnm_supplier_ncr',
    'hnm_contracts', 'hnm_contract_addenda',
    'hnm_canteen_milestones', 'hnm_canteen_pos_reconciliations', 'hnm_canteen_shifts',
    -- Nhat ky kiem toan & Cau hinh he thong
    'audit_logs', 'audit_logs_default', 'hnm_audit_logs',
    'hnm_station_audit_logs', 'hnm_stocktake_audit_logs',
    'settings', 'system_settings', 'outbox_events',
    -- Kho ke toan, Lo ton, Dinh muc BOM, Lenh san xuat, Ban hang POS
    'ingredients', 'products', 'dishes', 'dish_bom_versions', 'dish_bom_items',
    'inventory_batches', 'stock_exports', 'fefo_export_requests', 'fefo_export_allocations',
    'ingredient_receipt_requests', 'production_batches', 'purchase_orders',
    'sales_transactions', 'waste_records', 'warehouse_catalog',
    'hnm_ingredients', 'hnm_products', 'hnm_dishes', 'hnm_dish_bom', 'hnm_dish_boms',
    'hnm_bom_versions', 'hnm_diet_bom_items', 'hnm_diets', 'hnm_departments',
    'hnm_inventory_batches', 'hnm_inventory_transactions',
    'hnm_stock_receipts', 'hnm_stock_receipt_items',
    'hnm_stock_issues', 'hnm_stock_issue_items',
    'hnm_purchase_orders', 'hnm_po_items', 'hnm_purchase_receipts', 'hnm_purchase_receipt_lines',
    'hnm_production_batches', 'hnm_production_inputs', 'hnm_production_plans', 'hnm_production_plan_history',
    'hnm_batches', 'hnm_batch_ingredients', 'hnm_batch_movements',
    'hnm_delivery_batches', 'hnm_delivery_batch_lines',
    'hnm_pos_devices', 'hnm_pos_device_credentials', 'hnm_pos_device_sync_status', 'hnm_pos_orders',
    'hnm_supermarket_items', 'hnm_supermarket_transactions',
    'hnm_waste_records', 'hnm_waste_revisions', 'hnm_waste_archive_log',
    'hnm_stocktake_sessions', 'hnm_stocktake_lines',
    -- ATTP, QA, Bao cao quan tri, Van ban
    'ccp_soft_gate_overrides', 'sabl_delivery_actions', 'sabl_delivery_incidents', 'sabl_delivery_records',
    'therapeutic_bom_exports', 'therapeutic_delivery_requests', 'therapeutic_status_requests',
    'hnm_ccp_logs', 'hnm_cooking_ccp_logs', 'hnm_three_step_inspections',
    'hnm_qa_inspections', 'hnm_sample_retention', 'hnm_temperature_logs',
    'hnm_traceability_log', 'hnm_traceability_tags', 'hnm_storage_checks',
    'hnm_storage_incidents', 'hnm_storage_incident_assignments',
    'hnm_food_safety_alerts', 'hnm_food_safety_incidents', 'hnm_food_safety_incident_updates', 'hnm_food_safety_logs',
    'hnm_food_testing_logs', 'hnm_food_cost_actions', 'hnm_food_cost_rca_submissions', 'hnm_food_cost_reports',
    'hnm_sop_assessments', 'hnm_sop_provisional_approvals',
    'hnm_training_catalog', 'hnm_training_catalog_changes',
    'hnm_visual_a1_scores', 'hnm_visual_quiz_attempts', 'hnm_visual_quiz_changes', 'hnm_visual_quiz_questions',
    'hnm_management_reports', 'hnm_management_report_changes',
    'hnm_documents_repository', 'hnm_document_sequences', 'hnm_correspondences',
    'hnm_approval_requests', 'hnm_incidents', 'hnm_patient_allergies',
    'hnm_distribution_history', 'hnm_distribution_logs', 'hnm_meal_distributions',
    'hnm_daily_menus', 'hnm_menus', 'hnm_menu_items', 'hnm_menu_forecast', 'hnm_ingredient_prices',
    'hnm_aidet_evaluations', 'hnm_csat_actions', 'hnm_csat_corrections', 'hnm_csat_surveys',
    'document_folders', 'document_lines', 'document_metadata', 'document_sequences', 'documents',
    -- Bang luu tru cu
    'zz_archived_hnm_purchase_order_items_20261116',
    'zz_archived_purchase_order_details_20261116',
    'zz_archived_purchase_order_items_20261116',
    'zz_archived_purchase_orders_20261116'
  ];
begin
  foreach v_table in array v_restricted_tables loop
    if to_regclass('public.' || v_table) is not null then
      execute format('revoke insert, update, delete on table public.%I from anon;', v_table);
    end if;
  end loop;
end;
$$;

-- Khoa ghi truc tiep tu authenticated doi voi cac bang quan tri/tai chinh/audit nhay cam
-- (Bat buoc thao tac qua RPC SECURITY DEFINER co kiem tra vai tro)
do $$
declare
  v_table text;
  v_strict_rpc_only_tables text[] := array[
    'user_roles', 'role_permissions',
    'accounting_locks', 'accounting_periods',
    'audit_logs', 'audit_logs_default', 'hnm_audit_logs', 'hnm_station_audit_logs',
    'zz_archived_hnm_purchase_order_items_20261116',
    'zz_archived_purchase_order_details_20261116',
    'zz_archived_purchase_order_items_20261116',
    'zz_archived_purchase_orders_20261116'
  ];
begin
  foreach v_table in array v_strict_rpc_only_tables loop
    if to_regclass('public.' || v_table) is not null then
      execute format('revoke insert, update, delete on table public.%I from authenticated;', v_table);
    end if;
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- PHAN 3: GO POLICY MO RONG CHO PUBLIC/ANON TREN CAC BANG NOI BO
--         (Giu nguyen policy Kiosk anon tren hnm_therapeutic_orders, hnm_handover_slips,
--          hnm_leftover_meals, hnm_meal_adjustments, hnm_meal_samples, hnm_ingredient_requisitions)
-- ----------------------------------------------------------------------------
drop policy if exists "Allow all on contracts" on public.contracts;
drop policy if exists "Allow all on departments" on public.departments;
drop policy if exists "Allow all on employee_skills" on public.employee_skills;
drop policy if exists "Allow all on employees" on public.employees;
drop policy if exists "Allow all on kpi_evaluations" on public.kpi_evaluations;
drop policy if exists "Allow all on monthly_schedules" on public.monthly_schedules;
drop policy if exists "Allow all on overtime_requests" on public.overtime_requests;
drop policy if exists "Allow all on skills" on public.skills;
drop policy if exists "Allow all on timekeeping_logs" on public.timekeeping_logs;
drop policy if exists "Allow all on violations" on public.violations;
drop policy if exists "Allow all on work_shifts" on public.work_shifts;
drop policy if exists "Allow all" on public.hnm_inventory_batches;
drop policy if exists "Allow all" on public.hnm_stock_receipts;
drop policy if exists "Allow all" on public.hnm_stock_receipt_items;
drop policy if exists "Allow all for test" on public.hnm_correspondences;
drop policy if exists "Allow write hnm_batch_ingredients" on public.hnm_batch_ingredients;
drop policy if exists "Allow write hnm_diet_bom_items" on public.hnm_diet_bom_items;

-- Tao policy phan quyen chuan cho cac bang vua siet lai (chi authenticated co role phu hop)
create policy "rbac_contracts_manage" on public.contracts
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));

create policy "rbac_hr_read_auth" on public.employees
  for select to authenticated using (true);
create policy "rbac_hr_write_admin" on public.employees
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH']));

create policy "rbac_departments_read_auth" on public.departments
  for select to authenticated using (true);
create policy "rbac_departments_write_admin" on public.departments
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH']));

create policy "rbac_hnm_inventory_batches_rw" on public.hnm_inventory_batches
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT','QA']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']));

create policy "rbac_hnm_stock_receipts_rw" on public.hnm_stock_receipts
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT','QA']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']));

create policy "rbac_hnm_stock_receipt_items_rw" on public.hnm_stock_receipt_items
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT','QA']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']));

create policy "rbac_hnm_diet_bom_items_rw" on public.hnm_diet_bom_items
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','QA']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','QA']));

create policy "rbac_hnm_batch_ingredients_rw" on public.hnm_batch_ingredients
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','WAREHOUSE','KHO','QA']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','WAREHOUSE','KHO','QA']));

-- ----------------------------------------------------------------------------
-- PHAN 4: DONG BO DANH MUC NGUYEN LIEU (398 DONG), GO FK LOI THOI & KHOA CA TRUC
-- ----------------------------------------------------------------------------
-- 4.1. Dong bo du lieu tu hnm_ingredients (398 ban ghi) sang ingredients (dang 0 ban ghi)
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
  storage_type,
  min_stock_level,
  initial_stock,
  specification,
  recovery_rate,
  waste_rate,
  category_large,
  category_small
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
  h.storage_type::text,
  h.min_stock_level,
  h.initial_stock,
  h.specification::text,
  h.recovery_rate,
  h.waste_rate,
  h.category_large::text,
  h.category_small::text
from public.hnm_ingredients h
where coalesce(h.is_active, true) = true
on conflict (ingredient_id) do update set
  item_name = excluded.item_name,
  ingredient_name = excluded.ingredient_name,
  standard_price = excluded.standard_price,
  unit = excluded.unit,
  unit_of_measure = excluded.unit_of_measure,
  category = excluded.category,
  storage_type = excluded.storage_type,
  min_stock_level = excluded.min_stock_level,
  specification = excluded.specification,
  recovery_rate = excluded.recovery_rate,
  waste_rate = excluded.waste_rate,
  category_large = excluded.category_large,
  category_small = excluded.category_small,
  updated_at = now();

-- 4.2. Go khoa ngoai tro nham vao bang luu tru zz_archived_purchase_orders_20261116
alter table public.inventory_batches
  drop constraint if exists inventory_batches_source_po_id_fkey;

-- 4.3. Khoa chong ca mo coi tren shifts (shifts_null_staff hien la 0)
delete from public.shifts where staff_id is null;
alter table public.shifts alter column staff_id set not null;
create unique index if not exists idx_shifts_staff_date_type_unique
  on public.shifts (staff_id, shift_date, shift_type);

-- ----------------------------------------------------------------------------
-- PHAN 5: MINH BACH HOA BAO CAO P&L NGAY (BO HANG SO 5TR / 1.85TR / 49% GAN CUNG)
-- ----------------------------------------------------------------------------
create or replace function public.fn_close_daily_pl(p_date date default current_date)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_pos_revenue numeric(14,2) := 0;
  v_clinical_revenue numeric(14,2) := 0;
  v_net_revenue numeric(14,2) := 0;
  v_food_cost numeric(14,2) := 0;
  v_labor_cost numeric(14,2) := 0;
  v_utility_cost numeric(14,2) := 0;
  v_depreciation numeric(14,2) := 0;
  v_other_operating_cost numeric(14,2) := 0;
  v_gross_profit numeric(14,2) := 0;
  v_net_profit numeric(14,2) := 0;
  v_warnings text[] := array[]::text[];
begin
  if auth.uid() is null then
    raise exception 'Yeu cau dang nhap';
  end if;

  v_role := public.get_user_role(auth.uid());
  if not (v_role = any(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT'])) then
    raise exception 'Khong co quyen xem/chot P&L ngay (role=%)', v_role;
  end if;

  select coalesce(sum(total_gross_amount), 0)
    into v_pos_revenue
  from public.sales_transactions
  where created_at::date = p_date
    and status in ('COMPLETED', 'PAID');

  select coalesce(sum(coalesce(total_price, coalesce(unit_price, 0) * coalesce(quantity, 1))), 0)
    into v_clinical_revenue
  from public.hnm_therapeutic_orders
  where order_date = p_date
    and coalesce(status, '') not in ('CANCELLED', 'VOID');

  v_net_revenue := v_pos_revenue + v_clinical_revenue;

  -- Gia von thuc xuat tu kho (khong tu nhan 49% khi chua co phieu xuat)
  select coalesce(sum(total_value), 0)
    into v_food_cost
  from public.stock_exports
  where export_date = p_date;

  if v_net_revenue > 0 and v_food_cost = 0 then
    v_warnings := array_append(v_warnings, 'WARN_SOFT: Chua co phieu xuat kho (stock_exports) trong ngay; gia von nguyen lieu dang bang 0.');
  end if;

  -- Chi phi van hanh thuc te tu daily_operating_costs (khong gan cung 5.000.000 / 1.850.000)
  if to_regclass('public.daily_operating_costs') is not null then
    execute $q$
      select
        coalesce(sum(case when upper(coalesce(cost_type, category, '')) in ('LABOR', 'NHAN_CONG') then amount else 0 end), 0),
        coalesce(sum(case when upper(coalesce(cost_type, category, '')) in ('UTILITY', 'DIEN_NUOC') then amount else 0 end), 0),
        coalesce(sum(case when upper(coalesce(cost_type, category, '')) in ('DEPRECIATION', 'KHAU_HAO') then amount else 0 end), 0),
        coalesce(sum(case when upper(coalesce(cost_type, category, '')) not in ('LABOR', 'NHAN_CONG', 'UTILITY', 'DIEN_NUOC', 'DEPRECIATION', 'KHAU_HAO') then amount else 0 end), 0)
      from public.daily_operating_costs
      where cost_date = $1
    $q$
    into v_labor_cost, v_utility_cost, v_depreciation, v_other_operating_cost
    using p_date;
  end if;

  if (v_labor_cost + v_utility_cost + v_depreciation + v_other_operating_cost) = 0 then
    v_warnings := array_append(v_warnings, 'INFO: Chua co du lieu chi phi van hanh ngay trong daily_operating_costs; he thong hien 0 thay vi uoc tinh mac dinh.');
  end if;

  v_gross_profit := v_net_revenue - v_food_cost;
  v_net_profit := v_gross_profit - (v_labor_cost + v_utility_cost + v_depreciation + v_other_operating_cost);

  return json_build_object(
    'report_date', p_date,
    'pos_revenue', v_pos_revenue,
    'clinical_revenue', v_clinical_revenue,
    'net_revenue', v_net_revenue,
    'food_cost', v_food_cost,
    'labor_cost', v_labor_cost,
    'utility_cost', v_utility_cost,
    'depreciation', v_depreciation,
    'other_operating_cost', v_other_operating_cost,
    'gross_profit', v_gross_profit,
    'net_profit', v_net_profit,
    'is_estimated', false,
    'soft_warnings', to_json(v_warnings)
  );
end;
$$;

revoke all on function public.fn_close_daily_pl(date) from public;
grant execute on function public.fn_close_daily_pl(date) to authenticated;

notify pgrst, 'reload schema';

commit;