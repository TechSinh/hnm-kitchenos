-- Supabase advisor auth_rls_initplan (production 2026-12-14): 156 policy gọi auth.uid()/auth.role()... chưa bọc (select ...) nên bị tính lại từng dòng.
-- Chỉ thay auth.<hàm>() thành (select auth.<hàm>()) trong USING / WITH CHECK, không đổi logic, vai trò (TO), lệnh (FOR) hay loại policy. Sinh từ định nghĩa thật trên production.
-- ALTER POLICY không bỏ/tạo lại policy nên không có khoảng hở RLS. Mỗi lệnh có điều kiện exists: DB nào thiếu bảng/policy (chuỗi migration local chưa có hết bảng của production) thì bỏ qua, không lỗi.
-- Hoàn tác: docs/rollback/20261214030000_rls_initplan_wrap_auth_calls.undo.sql (đưa về đúng định nghĩa cũ, KHÔNG chạy tự động).

do $$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'accounting_locks' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."accounting_locks" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'accounting_periods' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."accounting_periods" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'audit_logs' and policyname = 'Allow read for ADMIN, QA, MANAGER') then
    execute $q$alter policy "Allow read for ADMIN, QA, MANAGER" on public."audit_logs" using ((upper(COALESCE(get_user_role((select auth.uid())), ''::text)) = ANY (ARRAY['ADMIN'::text, 'QA'::text, 'MANAGER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'audit_logs_default' and policyname = 'audit_logs_admin_read_default') then
    execute $q$alter policy "audit_logs_admin_read_default" on public."audit_logs_default" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'branches' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."branches" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'branches' and policyname = 'warehouse_write') then
    execute $q$alter policy "warehouse_write" on public."branches" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ccp_soft_gate_overrides' and policyname = 'ccp_overrides_authorized_read') then
    execute $q$alter policy "ccp_overrides_authorized_read" on public."ccp_soft_gate_overrides" using ((COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'confidential_supplier_contracts' and policyname = 'finance_contract_read') then
    execute $q$alter policy "finance_contract_read" on public."confidential_supplier_contracts" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'confidential_supplier_contracts' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."confidential_supplier_contracts" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'confidential_supplier_contracts' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."confidential_supplier_contracts" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'confidential_supplier_contracts' and policyname = 'supplier_contract_read_authorized') then
    execute $q$alter policy "supplier_contract_read_authorized" on public."confidential_supplier_contracts" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_cost_insert') then
    execute $q$alter policy "finance_cost_insert" on public."daily_operating_costs" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_cost_select') then
    execute $q$alter policy "finance_cost_select" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_cost_update') then
    execute $q$alter policy "finance_cost_update" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_490_insert') then
    execute $q$alter policy "finance_forward_490_insert" on public."daily_operating_costs" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_490_update') then
    execute $q$alter policy "finance_forward_490_update" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_insert') then
    execute $q$alter policy "finance_forward_insert" on public."daily_operating_costs" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'daily_operating_costs' and policyname = 'finance_forward_update') then
    execute $q$alter policy "finance_forward_update" on public."daily_operating_costs" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dishes' and policyname = 'dishes_write_admin') then
    execute $q$alter policy "dishes_write_admin" on public."dishes" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'document_lines' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."document_lines" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'document_sequences' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."document_sequences" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'documents' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."documents" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_aidet_evaluations' and policyname = 'aidet_evaluations_read') then
    execute $q$alter policy "aidet_evaluations_read" on public."hnm_aidet_evaluations" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_approval_requests' and policyname = 'hnm_approval_requests_select') then
    execute $q$alter policy "hnm_approval_requests_select" on public."hnm_approval_requests" using ((has_any_role(ARRAY['ADMIN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text]) OR (created_by = (select auth.uid()))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_attendance' and policyname = 'finance_payroll_source_read') then
    execute $q$alter policy "finance_payroll_source_read" on public."hnm_attendance" using ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'FINANCE'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_canteen_milestones' and policyname = 'canteen_milestones_read') then
    execute $q$alter policy "canteen_milestones_read" on public."hnm_canteen_milestones" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_canteen_pos_reconciliations' and policyname = 'canteen_reconciliation_read') then
    execute $q$alter policy "canteen_reconciliation_read" on public."hnm_canteen_pos_reconciliations" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_canteen_pos_reconciliations' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."hnm_canteen_pos_reconciliations" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_canteen_pos_reconciliations' and policyname = 'finance_reconciliation_read') then
    execute $q$alter policy "finance_reconciliation_read" on public."hnm_canteen_pos_reconciliations" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_contract_addenda' and policyname = 'hnm_contract_addenda_admin_read') then
    execute $q$alter policy "hnm_contract_addenda_admin_read" on public."hnm_contract_addenda" using ((((select auth.uid()) IS NOT NULL) AND (COALESCE(get_user_role((select auth.uid())), ''::text) = 'ADMIN'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_csat_actions' and policyname = 'csat_action_read') then
    execute $q$alter policy "csat_action_read" on public."hnm_csat_actions" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_csat_surveys' and policyname = 'csat_survey_read') then
    execute $q$alter policy "csat_survey_read" on public."hnm_csat_surveys" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_dish_bom' and policyname = 'p_read_dish_bom') then
    execute $q$alter policy "p_read_dish_bom" on public."hnm_dish_bom" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_dish_boms' and policyname = 'allow_all_hnm_dish_boms') then
    execute $q$alter policy "allow_all_hnm_dish_boms" on public."hnm_dish_boms" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_dishes' and policyname = 'p_read_dishes') then
    execute $q$alter policy "p_read_dishes" on public."hnm_dishes" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_documents_repository' and policyname = 'allow_write_documents') then
    execute $q$alter policy "allow_write_documents" on public."hnm_documents_repository" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_employees' and policyname = 'admin_write_hnm_employees') then
    execute $q$alter policy "admin_write_hnm_employees" on public."hnm_employees" using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = (select auth.uid())) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text])))))) with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = (select auth.uid())) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_employees' and policyname = 'auth_read_hnm_employees') then
    execute $q$alter policy "auth_read_hnm_employees" on public."hnm_employees" using (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_cost_actions' and policyname = 'food_cost_actions_read') then
    execute $q$alter policy "food_cost_actions_read" on public."hnm_food_cost_actions" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_cost_rca_submissions' and policyname = 'food_cost_rca_admin_bod') then
    execute $q$alter policy "food_cost_rca_admin_bod" on public."hnm_food_cost_rca_submissions" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_cost_reports' and policyname = 'food_cost_reports_read') then
    execute $q$alter policy "food_cost_reports_read" on public."hnm_food_cost_reports" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_safety_alerts' and policyname = 'safety_alerts_read') then
    execute $q$alter policy "safety_alerts_read" on public."hnm_food_safety_alerts" using (((get_user_role((select auth.uid())) = 'ADMIN'::text) OR (get_user_role((select auth.uid())) = recipient_role)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_safety_incident_updates' and policyname = 'safety_updates_read') then
    execute $q$alter policy "safety_updates_read" on public."hnm_food_safety_incident_updates" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_safety_incidents' and policyname = 'safety_incidents_read') then
    execute $q$alter policy "safety_incidents_read" on public."hnm_food_safety_incidents" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_safety_logs' and policyname = 'food_safety_log_read') then
    execute $q$alter policy "food_safety_log_read" on public."hnm_food_safety_logs" using ((COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_food_testing_logs' and policyname = 'Allow write for QA, ADMIN') then
    execute $q$alter policy "Allow write for QA, ADMIN" on public."hnm_food_testing_logs" with check ((upper(COALESCE(get_user_role((select auth.uid())), ''::text)) = ANY (ARRAY['QA'::text, 'ADMIN'::text, 'MANAGER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_handover_slips' and policyname = 'auth_all_hnm_handover_slips') then
    execute $q$alter policy "auth_all_hnm_handover_slips" on public."hnm_handover_slips" using (((select auth.uid()) IS NOT NULL)) with check (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_handover_slips' and policyname = 'p_read_handover_slips') then
    execute $q$alter policy "p_read_handover_slips" on public."hnm_handover_slips" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_handover_slips' and policyname = 'p_write_handover_slips') then
    execute $q$alter policy "p_write_handover_slips" on public."hnm_handover_slips" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_hospital_invoice_items' and policyname = 'p_read_hospital_invoice_items') then
    execute $q$alter policy "p_read_hospital_invoice_items" on public."hnm_hospital_invoice_items" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_hospital_invoice_items' and policyname = 'p_write_hospital_invoice_items') then
    execute $q$alter policy "p_write_hospital_invoice_items" on public."hnm_hospital_invoice_items" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_hospital_invoices' and policyname = 'p_read_hospital_invoices') then
    execute $q$alter policy "p_read_hospital_invoices" on public."hnm_hospital_invoices" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_hospital_invoices' and policyname = 'p_write_hospital_invoices') then
    execute $q$alter policy "p_write_hospital_invoices" on public."hnm_hospital_invoices" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_ingredient_mappings' and policyname = 'p_read_mappings') then
    execute $q$alter policy "p_read_mappings" on public."hnm_ingredient_mappings" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_ingredient_prices' and policyname = 'hnm_ip_write') then
    execute $q$alter policy "hnm_ip_write" on public."hnm_ingredient_prices" with check ((created_by = ((select auth.uid()))::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_ingredients' and policyname = 'hnm_ingredients_write_roles') then
    execute $q$alter policy "hnm_ingredients_write_roles" on public."hnm_ingredients" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_ingredients' and policyname = 'p_read_ingredients') then
    execute $q$alter policy "p_read_ingredients" on public."hnm_ingredients" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_kitchen_staff_accounts' and policyname = 'auth_all_hnm_kitchen_staff_accounts') then
    execute $q$alter policy "auth_all_hnm_kitchen_staff_accounts" on public."hnm_kitchen_staff_accounts" using (((select auth.uid()) IS NOT NULL)) with check (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_leftover_meals' and policyname = 'auth_all_hnm_leftover_meals') then
    execute $q$alter policy "auth_all_hnm_leftover_meals" on public."hnm_leftover_meals" using (((select auth.uid()) IS NOT NULL)) with check (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_management_report_changes' and policyname = 'management_report_changes_read') then
    execute $q$alter policy "management_report_changes_read" on public."hnm_management_report_changes" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_management_reports' and policyname = 'management_reports_read') then
    execute $q$alter policy "management_reports_read" on public."hnm_management_reports" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_meal_adjustments' and policyname = 'auth_all_hnm_meal_adjustments') then
    execute $q$alter policy "auth_all_hnm_meal_adjustments" on public."hnm_meal_adjustments" using (((select auth.uid()) IS NOT NULL)) with check (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_menu_forecast' and policyname = 'hnm_forecast_update') then
    execute $q$alter policy "hnm_forecast_update" on public."hnm_menu_forecast" using ((created_by = ((select auth.uid()))::text)) with check ((created_by = ((select auth.uid()))::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_menu_forecast' and policyname = 'hnm_forecast_write') then
    execute $q$alter policy "hnm_forecast_write" on public."hnm_menu_forecast" with check ((created_by = ((select auth.uid()))::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_menu_items' and policyname = 'menu_items_write') then
    execute $q$alter policy "menu_items_write" on public."hnm_menu_items" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_490_insert') then
    execute $q$alter policy "finance_forward_490_insert" on public."hnm_payrolls" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_490_update') then
    execute $q$alter policy "finance_forward_490_update" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_insert') then
    execute $q$alter policy "finance_forward_insert" on public."hnm_payrolls" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_forward_update') then
    execute $q$alter policy "finance_forward_update" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_payroll_insert') then
    execute $q$alter policy "finance_payroll_insert" on public."hnm_payrolls" with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_payroll_select') then
    execute $q$alter policy "finance_payroll_select" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_payrolls' and policyname = 'finance_payroll_update') then
    execute $q$alter policy "finance_payroll_update" on public."hnm_payrolls" using ((get_user_role((select auth.uid())) = 'FINANCE'::text)) with check ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_po_items' and policyname = 'hnm_po_items_read_roles') then
    execute $q$alter policy "hnm_po_items_read_roles" on public."hnm_po_items" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_po_items' and policyname = 'hnm_po_items_write_roles') then
    execute $q$alter policy "hnm_po_items_write_roles" on public."hnm_po_items" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_pos_orders' and policyname = 'pos_write') then
    execute $q$alter policy "pos_write" on public."hnm_pos_orders" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_order_items' and policyname = 'p_manage_po_items') then
    execute $q$alter policy "p_manage_po_items" on public."hnm_purchase_order_items" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_orders' and policyname = 'hnm_po_delete_admin') then
    execute $q$alter policy "hnm_po_delete_admin" on public."hnm_purchase_orders" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_orders' and policyname = 'hnm_po_insert_roles') then
    execute $q$alter policy "hnm_po_insert_roles" on public."hnm_purchase_orders" with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_orders' and policyname = 'hnm_po_read_roles') then
    execute $q$alter policy "hnm_po_read_roles" on public."hnm_purchase_orders" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_orders' and policyname = 'hnm_po_update_roles') then
    execute $q$alter policy "hnm_po_update_roles" on public."hnm_purchase_orders" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_purchase_orders' and policyname = 'p_manage_po') then
    execute $q$alter policy "p_manage_po" on public."hnm_purchase_orders" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_salary_scales' and policyname = 'finance_payroll_scale_insert') then
    execute $q$alter policy "finance_payroll_scale_insert" on public."hnm_salary_scales" with check ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'FINANCE'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_salary_scales' and policyname = 'finance_payroll_scale_update') then
    execute $q$alter policy "finance_payroll_scale_update" on public."hnm_salary_scales" using ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'FINANCE'::text))) with check ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'FINANCE'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_salary_scales' and policyname = 'finance_payroll_source_read') then
    execute $q$alter policy "finance_payroll_source_read" on public."hnm_salary_scales" using ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'FINANCE'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_sample_retention' and policyname = 'Allow write for CHEF, QA, ADMIN') then
    execute $q$alter policy "Allow write for CHEF, QA, ADMIN" on public."hnm_sample_retention" with check ((upper(COALESCE(get_user_role((select auth.uid())), ''::text)) = ANY (ARRAY['CHEF'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_sop_assessments' and policyname = 'sop_assessments_read') then
    execute $q$alter policy "sop_assessments_read" on public."hnm_sop_assessments" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_sop_provisional_approvals' and policyname = 'sop_provisional_read') then
    execute $q$alter policy "sop_provisional_read" on public."hnm_sop_provisional_approvals" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_staff_profiles' and policyname = 'p_read_staff') then
    execute $q$alter policy "p_read_staff" on public."hnm_staff_profiles" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_stocktake_audit_logs' and policyname = 'stocktake_audit_logs_read') then
    execute $q$alter policy "stocktake_audit_logs_read" on public."hnm_stocktake_audit_logs" using ((COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'TQL_DU_AN'::text, 'QLC'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_stocktake_lines' and policyname = 'hnm_stocktake_lines_read') then
    execute $q$alter policy "hnm_stocktake_lines_read" on public."hnm_stocktake_lines" using ((((select auth.uid()) IS NOT NULL) AND (COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_stocktake_sessions' and policyname = 'hnm_stocktake_sessions_read') then
    execute $q$alter policy "hnm_stocktake_sessions_read" on public."hnm_stocktake_sessions" using ((((select auth.uid()) IS NOT NULL) AND (COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_storage_checks' and policyname = 'storage_checks_read') then
    execute $q$alter policy "storage_checks_read" on public."hnm_storage_checks" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_storage_incident_assignments' and policyname = 'storage_assignments_read') then
    execute $q$alter policy "storage_assignments_read" on public."hnm_storage_incident_assignments" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_storage_incidents' and policyname = 'storage_incidents_read') then
    execute $q$alter policy "storage_incidents_read" on public."hnm_storage_incidents" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_assessments' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."hnm_supplier_assessments" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_assessments' and policyname = 'supplier_assessments_read') then
    execute $q$alter policy "supplier_assessments_read" on public."hnm_supplier_assessments" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_contracts' and policyname = 'p_read_supplier_contracts') then
    execute $q$alter policy "p_read_supplier_contracts" on public."hnm_supplier_contracts" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_documents' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."hnm_supplier_documents" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_ncr' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."hnm_supplier_ncr" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_ncr' and policyname = 'supplier_ncr_read') then
    execute $q$alter policy "supplier_ncr_read" on public."hnm_supplier_ncr" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_payments' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."hnm_supplier_payments" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_supplier_price_positions' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."hnm_supplier_price_positions" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_temperature_logs' and policyname = 'Allow write for WAREHOUSE, CHEF, QA, ADMIN') then
    execute $q$alter policy "Allow write for WAREHOUSE, CHEF, QA, ADMIN" on public."hnm_temperature_logs" with check ((upper(COALESCE(get_user_role((select auth.uid())), ''::text)) = ANY (ARRAY['WAREHOUSE'::text, 'CHEF'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_therapeutic_orders' and policyname = 'auth_read_hnm_therapeutic_orders') then
    execute $q$alter policy "auth_read_hnm_therapeutic_orders" on public."hnm_therapeutic_orders" using (((select auth.uid()) IS NOT NULL))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_therapeutic_orders' and policyname = 'staff_write_hnm_therapeutic_orders') then
    execute $q$alter policy "staff_write_hnm_therapeutic_orders" on public."hnm_therapeutic_orders" using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = (select auth.uid())) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text, 'WAREHOUSE'::text, 'KHO'::text, 'CHEF'::text, 'BEP'::text, 'QA'::text, 'COURIER'::text])))))) with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = (select auth.uid())) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text, 'WAREHOUSE'::text, 'KHO'::text, 'CHEF'::text, 'BEP'::text, 'QA'::text, 'COURIER'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_traceability_tags' and policyname = 'Allow write for WAREHOUSE, QA, ADMIN') then
    execute $q$alter policy "Allow write for WAREHOUSE, QA, ADMIN" on public."hnm_traceability_tags" with check ((upper(COALESCE(get_user_role((select auth.uid())), ''::text)) = ANY (ARRAY['WAREHOUSE'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_training_catalog' and policyname = 'training_catalog_read') then
    execute $q$alter policy "training_catalog_read" on public."hnm_training_catalog" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_visual_a1_scores' and policyname = 'visual_scores_read') then
    execute $q$alter policy "visual_scores_read" on public."hnm_visual_a1_scores" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_waste_archive_log' and policyname = 'waste_archive_log_read') then
    execute $q$alter policy "waste_archive_log_read" on public."hnm_waste_archive_log" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hnm_waste_revisions' and policyname = 'waste_revision_read') then
    execute $q$alter policy "waste_revision_read" on public."hnm_waste_revisions" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ingredients' and policyname = 'ingredients_write_admin') then
    execute $q$alter policy "ingredients_write_admin" on public."ingredients" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'outbox_events' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."outbox_events" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'payrolls' and policyname = 'payrolls_delete_admin') then
    execute $q$alter policy "payrolls_delete_admin" on public."payrolls" using ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'payrolls' and policyname = 'payrolls_insert_roles') then
    execute $q$alter policy "payrolls_insert_roles" on public."payrolls" with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'payrolls' and policyname = 'payrolls_select_roles') then
    execute $q$alter policy "payrolls_select_roles" on public."payrolls" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'payrolls' and policyname = 'payrolls_update_roles') then
    execute $q$alter policy "payrolls_update_roles" on public."payrolls" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'production_batches' and policyname = 'kitchen_write') then
    execute $q$alter policy "kitchen_write" on public."production_batches" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'products' and policyname = 'products_write_admin') then
    execute $q$alter policy "products_write_admin" on public."products" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sabl_delivery_records' and policyname = 'sabl_delivery_records_read') then
    execute $q$alter policy "sabl_delivery_records_read" on public."sabl_delivery_records" using ((COALESCE(get_user_role((select auth.uid())), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sales_transaction_items' and policyname = 'p_read_sales_transaction_items') then
    execute $q$alter policy "p_read_sales_transaction_items" on public."sales_transaction_items" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sales_transaction_items' and policyname = 'p_write_sales_transaction_items') then
    execute $q$alter policy "p_write_sales_transaction_items" on public."sales_transaction_items" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sales_transactions' and policyname = 'p_read_sales_transactions') then
    execute $q$alter policy "p_read_sales_transactions" on public."sales_transactions" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sales_transactions' and policyname = 'p_write_sales_transactions') then
    execute $q$alter policy "p_write_sales_transactions" on public."sales_transactions" using (((select auth.role()) = 'authenticated'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'settings' and policyname = 'settings_write_admin') then
    execute $q$alter policy "settings_write_admin" on public."settings" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'staff' and policyname = 'hnm_import_admin_insert') then
    execute $q$alter policy "hnm_import_admin_insert" on public."staff" with check ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'ADMIN'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'staff' and policyname = 'hnm_import_admin_select') then
    execute $q$alter policy "hnm_import_admin_select" on public."staff" using ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'ADMIN'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'staff' and policyname = 'hnm_import_admin_update') then
    execute $q$alter policy "hnm_import_admin_update" on public."staff" using ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'ADMIN'::text))) with check ((((select auth.uid()) IS NOT NULL) AND (get_user_role((select auth.uid())) = 'ADMIN'::text)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_debt_payments' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."supplier_debt_payments" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_debts' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."supplier_debts" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_payables' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."supplier_payables" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_payables' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."supplier_payables" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_payables' and policyname = 'finance_payables_read') then
    execute $q$alter policy "finance_payables_read" on public."supplier_payables" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_payables' and policyname = 'supplier_payables_read_authorized') then
    execute $q$alter policy "supplier_payables_read_authorized" on public."supplier_payables" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_payments' and policyname = 'policy_read') then
    execute $q$alter policy "policy_read" on public."supplier_payments" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_price_history' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."supplier_price_history" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_price_history' and policyname = 'read_prices_history') then
    execute $q$alter policy "read_prices_history" on public."supplier_price_history" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_prices' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."supplier_prices" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'supplier_prices' and policyname = 'read_prices') then
    execute $q$alter policy "read_prices" on public."supplier_prices" using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = (select auth.uid())) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text]))))))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'suppliers' and policyname = 'suppliers_read_roles') then
    execute $q$alter policy "suppliers_read_roles" on public."suppliers" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'suppliers' and policyname = 'suppliers_write_roles') then
    execute $q$alter policy "suppliers_write_roles" on public."suppliers" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'system_settings' and policyname = 'system_settings_write_admin') then
    execute $q$alter policy "system_settings_write_admin" on public."system_settings" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_roles' and policyname = 'user_roles_read_self') then
    execute $q$alter policy "user_roles_read_self" on public."user_roles" using ((id = (select auth.uid())))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'users' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."users" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'waste_records' and policyname = 'waste_create') then
    execute $q$alter policy "waste_create" on public."waste_records" with check (((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])) AND (created_by = (select auth.uid())) AND (archived_at IS NULL)))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_order_details_20261116' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."zz_archived_purchase_order_details_20261116" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_order_details_20261116' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."zz_archived_purchase_order_details_20261116" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_order_details_20261116' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."zz_archived_purchase_order_details_20261116" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_orders_20261116' and policyname = 'admin_write') then
    execute $q$alter policy "admin_write" on public."zz_archived_purchase_orders_20261116" using ((get_user_role((select auth.uid())) = 'ADMIN'::text)) with check ((get_user_role((select auth.uid())) = 'ADMIN'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_orders_20261116' and policyname = 'finance_forward_490_select') then
    execute $q$alter policy "finance_forward_490_select" on public."zz_archived_purchase_orders_20261116" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_orders_20261116' and policyname = 'finance_forward_select') then
    execute $q$alter policy "finance_forward_select" on public."zz_archived_purchase_orders_20261116" using ((get_user_role((select auth.uid())) = 'FINANCE'::text))$q$;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zz_archived_purchase_orders_20261116' and policyname = 'purchase_orders_ops_all') then
    execute $q$alter policy "purchase_orders_ops_all" on public."zz_archived_purchase_orders_20261116" using ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text]))) with check ((get_user_role((select auth.uid())) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))$q$;
  end if;
end
$$;
