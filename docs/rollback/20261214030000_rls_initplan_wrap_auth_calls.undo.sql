-- HOÀN TÁC cho 20261214030000_rls_initplan_wrap_auth_calls.sql. KHÔNG nằm trong supabase/migrations, chỉ chạy tay khi cần.

alter policy "admin_write" on public."accounting_locks"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."accounting_periods"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "Allow read for ADMIN, QA, MANAGER" on public."audit_logs"
  using ((upper(COALESCE(get_user_role(auth.uid()), ''::text)) = ANY (ARRAY['ADMIN'::text, 'QA'::text, 'MANAGER'::text])));

alter policy "audit_logs_admin_read_default" on public."audit_logs_default"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."branches"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "warehouse_write" on public."branches"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));

alter policy "ccp_overrides_authorized_read" on public."ccp_soft_gate_overrides"
  using ((COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "finance_contract_read" on public."confidential_supplier_contracts"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_select" on public."confidential_supplier_contracts"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."confidential_supplier_contracts"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "supplier_contract_read_authorized" on public."confidential_supplier_contracts"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));

alter policy "admin_write" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "finance_cost_insert" on public."daily_operating_costs"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_cost_select" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_cost_update" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_insert" on public."daily_operating_costs"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_select" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_update" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_insert" on public."daily_operating_costs"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_update" on public."daily_operating_costs"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "dishes_write_admin" on public."dishes"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."document_lines"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."document_sequences"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."documents"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "aidet_evaluations_read" on public."hnm_aidet_evaluations"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "hnm_approval_requests_select" on public."hnm_approval_requests"
  using ((has_any_role(ARRAY['ADMIN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text]) OR (created_by = auth.uid())));

alter policy "finance_payroll_source_read" on public."hnm_attendance"
  using (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'FINANCE'::text)));

alter policy "canteen_milestones_read" on public."hnm_canteen_milestones"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "canteen_reconciliation_read" on public."hnm_canteen_pos_reconciliations"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])));

alter policy "finance_forward_490_select" on public."hnm_canteen_pos_reconciliations"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_reconciliation_read" on public."hnm_canteen_pos_reconciliations"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "hnm_contract_addenda_admin_read" on public."hnm_contract_addenda"
  using (((auth.uid() IS NOT NULL) AND (COALESCE(get_user_role(auth.uid()), ''::text) = 'ADMIN'::text)));

alter policy "csat_action_read" on public."hnm_csat_actions"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "csat_survey_read" on public."hnm_csat_surveys"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "p_read_dish_bom" on public."hnm_dish_bom"
  using ((auth.role() = 'authenticated'::text));

alter policy "allow_all_hnm_dish_boms" on public."hnm_dish_boms"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "p_read_dishes" on public."hnm_dishes"
  using ((auth.role() = 'authenticated'::text));

alter policy "allow_write_documents" on public."hnm_documents_repository"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write_hnm_employees" on public."hnm_employees"
  using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = auth.uid()) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text]))))))
  with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = auth.uid()) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text]))))));

alter policy "auth_read_hnm_employees" on public."hnm_employees"
  using ((auth.uid() IS NOT NULL));

alter policy "food_cost_actions_read" on public."hnm_food_cost_actions"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "food_cost_rca_admin_bod" on public."hnm_food_cost_rca_submissions"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "food_cost_reports_read" on public."hnm_food_cost_reports"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "safety_alerts_read" on public."hnm_food_safety_alerts"
  using (((get_user_role(auth.uid()) = 'ADMIN'::text) OR (get_user_role(auth.uid()) = recipient_role)));

alter policy "safety_updates_read" on public."hnm_food_safety_incident_updates"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])));

alter policy "safety_incidents_read" on public."hnm_food_safety_incidents"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])));

alter policy "food_safety_log_read" on public."hnm_food_safety_logs"
  using ((COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "Allow write for QA, ADMIN" on public."hnm_food_testing_logs"
  with check ((upper(COALESCE(get_user_role(auth.uid()), ''::text)) = ANY (ARRAY['QA'::text, 'ADMIN'::text, 'MANAGER'::text])));

alter policy "auth_all_hnm_handover_slips" on public."hnm_handover_slips"
  using ((auth.uid() IS NOT NULL))
  with check ((auth.uid() IS NOT NULL));

alter policy "p_read_handover_slips" on public."hnm_handover_slips"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_write_handover_slips" on public."hnm_handover_slips"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_read_hospital_invoice_items" on public."hnm_hospital_invoice_items"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_write_hospital_invoice_items" on public."hnm_hospital_invoice_items"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_read_hospital_invoices" on public."hnm_hospital_invoices"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_write_hospital_invoices" on public."hnm_hospital_invoices"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_read_mappings" on public."hnm_ingredient_mappings"
  using ((auth.role() = 'authenticated'::text));

alter policy "hnm_ip_write" on public."hnm_ingredient_prices"
  with check ((created_by = (auth.uid())::text));

alter policy "hnm_ingredients_write_roles" on public."hnm_ingredients"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])));

alter policy "p_read_ingredients" on public."hnm_ingredients"
  using ((auth.role() = 'authenticated'::text));

alter policy "auth_all_hnm_kitchen_staff_accounts" on public."hnm_kitchen_staff_accounts"
  using ((auth.uid() IS NOT NULL))
  with check ((auth.uid() IS NOT NULL));

alter policy "auth_all_hnm_leftover_meals" on public."hnm_leftover_meals"
  using ((auth.uid() IS NOT NULL))
  with check ((auth.uid() IS NOT NULL));

alter policy "management_report_changes_read" on public."hnm_management_report_changes"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "management_reports_read" on public."hnm_management_reports"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "auth_all_hnm_meal_adjustments" on public."hnm_meal_adjustments"
  using ((auth.uid() IS NOT NULL))
  with check ((auth.uid() IS NOT NULL));

alter policy "hnm_forecast_update" on public."hnm_menu_forecast"
  using ((created_by = (auth.uid())::text))
  with check ((created_by = (auth.uid())::text));

alter policy "hnm_forecast_write" on public."hnm_menu_forecast"
  with check ((created_by = (auth.uid())::text));

alter policy "menu_items_write" on public."hnm_menu_items"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text])));

alter policy "finance_forward_490_insert" on public."hnm_payrolls"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_select" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_490_update" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_insert" on public."hnm_payrolls"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_update" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_payroll_insert" on public."hnm_payrolls"
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_payroll_select" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_payroll_update" on public."hnm_payrolls"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text))
  with check ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "hnm_po_items_read_roles" on public."hnm_po_items"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])));

alter policy "hnm_po_items_write_roles" on public."hnm_po_items"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])));

alter policy "pos_write" on public."hnm_pos_orders"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])));

alter policy "p_manage_po_items" on public."hnm_purchase_order_items"
  using ((auth.role() = 'authenticated'::text));

alter policy "hnm_po_delete_admin" on public."hnm_purchase_orders"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "hnm_po_insert_roles" on public."hnm_purchase_orders"
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])));

alter policy "hnm_po_read_roles" on public."hnm_purchase_orders"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])));

alter policy "hnm_po_update_roles" on public."hnm_purchase_orders"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])));

alter policy "p_manage_po" on public."hnm_purchase_orders"
  using ((auth.role() = 'authenticated'::text));

alter policy "finance_payroll_scale_insert" on public."hnm_salary_scales"
  with check (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'FINANCE'::text)));

alter policy "finance_payroll_scale_update" on public."hnm_salary_scales"
  using (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'FINANCE'::text)))
  with check (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'FINANCE'::text)));

alter policy "finance_payroll_source_read" on public."hnm_salary_scales"
  using (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'FINANCE'::text)));

alter policy "Allow write for CHEF, QA, ADMIN" on public."hnm_sample_retention"
  with check ((upper(COALESCE(get_user_role(auth.uid()), ''::text)) = ANY (ARRAY['CHEF'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])));

alter policy "sop_assessments_read" on public."hnm_sop_assessments"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "sop_provisional_read" on public."hnm_sop_provisional_approvals"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "p_read_staff" on public."hnm_staff_profiles"
  using ((auth.role() = 'authenticated'::text));

alter policy "stocktake_audit_logs_read" on public."hnm_stocktake_audit_logs"
  using ((COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'TQL_DU_AN'::text, 'QLC'::text])));

alter policy "hnm_stocktake_lines_read" on public."hnm_stocktake_lines"
  using (((auth.uid() IS NOT NULL) AND (COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))));

alter policy "hnm_stocktake_sessions_read" on public."hnm_stocktake_sessions"
  using (((auth.uid() IS NOT NULL) AND (COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))));

alter policy "storage_checks_read" on public."hnm_storage_checks"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'QA'::text])));

alter policy "storage_assignments_read" on public."hnm_storage_incident_assignments"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])));

alter policy "storage_incidents_read" on public."hnm_storage_incidents"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])));

alter policy "policy_read" on public."hnm_supplier_assessments"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "supplier_assessments_read" on public."hnm_supplier_assessments"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "p_read_supplier_contracts" on public."hnm_supplier_contracts"
  using ((auth.role() = 'authenticated'::text));

alter policy "policy_read" on public."hnm_supplier_documents"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "policy_read" on public."hnm_supplier_ncr"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "supplier_ncr_read" on public."hnm_supplier_ncr"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text, 'WAREHOUSE'::text])));

alter policy "policy_read" on public."hnm_supplier_payments"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "policy_read" on public."hnm_supplier_price_positions"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "Allow write for WAREHOUSE, CHEF, QA, ADMIN" on public."hnm_temperature_logs"
  with check ((upper(COALESCE(get_user_role(auth.uid()), ''::text)) = ANY (ARRAY['WAREHOUSE'::text, 'CHEF'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])));

alter policy "auth_read_hnm_therapeutic_orders" on public."hnm_therapeutic_orders"
  using ((auth.uid() IS NOT NULL));

alter policy "staff_write_hnm_therapeutic_orders" on public."hnm_therapeutic_orders"
  using ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = auth.uid()) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text, 'WAREHOUSE'::text, 'KHO'::text, 'CHEF'::text, 'BEP'::text, 'QA'::text, 'COURIER'::text]))))))
  with check ((EXISTS ( SELECT 1
   FROM user_roles ur
  WHERE ((ur.id = auth.uid()) AND (upper(ur.role) = ANY (ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'FINANCE'::text, 'KETOAN'::text, 'WAREHOUSE'::text, 'KHO'::text, 'CHEF'::text, 'BEP'::text, 'QA'::text, 'COURIER'::text]))))));

alter policy "Allow write for WAREHOUSE, QA, ADMIN" on public."hnm_traceability_tags"
  with check ((upper(COALESCE(get_user_role(auth.uid()), ''::text)) = ANY (ARRAY['WAREHOUSE'::text, 'QA'::text, 'ADMIN'::text, 'MANAGER'::text])));

alter policy "training_catalog_read" on public."hnm_training_catalog"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "visual_scores_read" on public."hnm_visual_a1_scores"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));

alter policy "waste_archive_log_read" on public."hnm_waste_archive_log"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "waste_revision_read" on public."hnm_waste_revisions"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "ingredients_write_admin" on public."ingredients"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "admin_write" on public."outbox_events"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "payrolls_delete_admin" on public."payrolls"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "payrolls_insert_roles" on public."payrolls"
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text])));

alter policy "payrolls_select_roles" on public."payrolls"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'FINANCE'::text])));

alter policy "payrolls_update_roles" on public."payrolls"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'KETOAN'::text, 'FINANCE'::text])));

alter policy "kitchen_write" on public."production_batches"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "products_write_admin" on public."products"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "sabl_delivery_records_read" on public."sabl_delivery_records"
  using ((COALESCE(get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));

alter policy "p_read_sales_transaction_items" on public."sales_transaction_items"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_write_sales_transaction_items" on public."sales_transaction_items"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_read_sales_transactions" on public."sales_transactions"
  using ((auth.role() = 'authenticated'::text));

alter policy "p_write_sales_transactions" on public."sales_transactions"
  using ((auth.role() = 'authenticated'::text));

alter policy "settings_write_admin" on public."settings"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "hnm_import_admin_insert" on public."staff"
  with check (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'ADMIN'::text)));

alter policy "hnm_import_admin_select" on public."staff"
  using (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'ADMIN'::text)));

alter policy "hnm_import_admin_update" on public."staff"
  using (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'ADMIN'::text)))
  with check (((auth.uid() IS NOT NULL) AND (get_user_role(auth.uid()) = 'ADMIN'::text)));

alter policy "policy_read" on public."supplier_debt_payments"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "policy_read" on public."supplier_debts"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "finance_forward_490_select" on public."supplier_payables"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."supplier_payables"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_payables_read" on public."supplier_payables"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "supplier_payables_read_authorized" on public."supplier_payables"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));

alter policy "policy_read" on public."supplier_payments"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text]))))));

alter policy "admin_write" on public."supplier_price_history"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "read_prices_history" on public."supplier_price_history"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text]))))));

alter policy "admin_write" on public."supplier_prices"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "read_prices" on public."supplier_prices"
  using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.id = auth.uid()) AND (user_roles.role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text]))))));

alter policy "suppliers_read_roles" on public."suppliers"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KETOAN'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text, 'FINANCE'::text])));

alter policy "suppliers_write_roles" on public."suppliers"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text, 'QA'::text])));

alter policy "system_settings_write_admin" on public."system_settings"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "user_roles_read_self" on public."user_roles"
  using ((id = auth.uid()));

alter policy "admin_write" on public."users"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "waste_create" on public."waste_records"
  with check (((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])) AND (created_by = auth.uid()) AND (archived_at IS NULL)));

alter policy "admin_write" on public."zz_archived_purchase_order_details_20261116"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "finance_forward_490_select" on public."zz_archived_purchase_order_details_20261116"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."zz_archived_purchase_order_details_20261116"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "admin_write" on public."zz_archived_purchase_orders_20261116"
  using ((get_user_role(auth.uid()) = 'ADMIN'::text))
  with check ((get_user_role(auth.uid()) = 'ADMIN'::text));

alter policy "finance_forward_490_select" on public."zz_archived_purchase_orders_20261116"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "finance_forward_select" on public."zz_archived_purchase_orders_20261116"
  using ((get_user_role(auth.uid()) = 'FINANCE'::text));

alter policy "purchase_orders_ops_all" on public."zz_archived_purchase_orders_20261116"
  using ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])))
  with check ((get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'KHO'::text, 'WAREHOUSE'::text])));
