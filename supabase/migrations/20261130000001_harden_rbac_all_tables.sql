-- =====================================================================
-- MIGRATION: 20261130000001_harden_rbac_all_tables.sql
-- Mục đích: Đồng bộ hóa toàn bộ chính sách RBAC trên 105 bảng nội bộ
-- và thu hẹp quyền anon trên 6 bảng danh mục/định mức (giữ nguyên luồng Kiosk & Survey)
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- PHẦN 1 (BƯỚC 3.6): THU HẸP QUYỀN ANON TRÊN 6 BẢNG DANH MỤC / ĐỊNH MỨC
-- ---------------------------------------------------------------------
DO $$
DECLARE
  v_tbl text;
  v_pol record;
BEGIN
  FOREACH v_tbl IN ARRAY ARRAY[
    'hnm_batch_ingredients',
    'hnm_batches',
    'hnm_diet_bom_items',
    'hnm_departments',
    'hnm_diets',
    'hnm_dishes'
  ]
  LOOP
    FOR v_pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = v_tbl
        AND 'anon' = ANY (roles)
    LOOP
      EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated', v_pol.policyname, v_tbl);
    END LOOP;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- PHẦN 2 (BƯỚC 3.7 - ĐỢT 1): DỌN POLICY ĐÈ RBAC & KHÓA NHÓM BẢO MẬT, LƯƠNG, TÀI CHÍNH
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow auth" ON public.hnm_pos_orders;

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_dish_boms;
DROP POLICY IF EXISTS "authenticated_read_hnm_dish_boms" ON public.hnm_dish_boms;
CREATE POLICY "authenticated_read_hnm_dish_boms"
  ON public.hnm_dish_boms FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_menu_items;
DROP POLICY IF EXISTS "Allow auth" ON public.hnm_documents_repository;
DROP POLICY IF EXISTS "Allow auth" ON public.dishes;
DROP POLICY IF EXISTS "Allow auth" ON public.documents;
DROP POLICY IF EXISTS "Allow auth" ON public.document_lines;
DROP POLICY IF EXISTS "Allow auth" ON public.document_sequences;
DROP POLICY IF EXISTS "Allow auth" ON public.ingredients;
DROP POLICY IF EXISTS "auth_rw_products" ON public.products;

DROP POLICY IF EXISTS "Allow all for auth" ON public.production_batches;
DROP POLICY IF EXISTS "auth_rw_production_batches" ON public.production_batches;
DROP POLICY IF EXISTS "operations_authenticated" ON public.production_batches;
DROP POLICY IF EXISTS "authenticated_read_production_batches" ON public.production_batches;
CREATE POLICY "authenticated_read_production_batches"
  ON public.production_batches FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_rw_zz_archived_purchase_order_items_20261116" ON public.zz_archived_purchase_order_items_20261116;
DROP POLICY IF EXISTS "admin_write_zz_archived_po_items" ON public.zz_archived_purchase_order_items_20261116;
DROP POLICY IF EXISTS "authenticated_read_zz_archived_po_items" ON public.zz_archived_purchase_order_items_20261116;
CREATE POLICY "admin_write_zz_archived_po_items"
  ON public.zz_archived_purchase_order_items_20261116 FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']));
CREATE POLICY "authenticated_read_zz_archived_po_items"
  ON public.zz_archived_purchase_order_items_20261116 FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_pos_device_credentials;
DROP POLICY IF EXISTS "rbac_pos_device_credentials_admin" ON public.hnm_pos_device_credentials;
CREATE POLICY "rbac_pos_device_credentials_admin"
  ON public.hnm_pos_device_credentials FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_pos_devices;
DROP POLICY IF EXISTS "rbac_pos_devices_read" ON public.hnm_pos_devices;
DROP POLICY IF EXISTS "rbac_pos_devices_write" ON public.hnm_pos_devices;
CREATE POLICY "rbac_pos_devices_read" ON public.hnm_pos_devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_pos_devices_write" ON public.hnm_pos_devices FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'CASHIER', 'THUNGAN']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'CASHIER', 'THUNGAN']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_pos_device_sync_status;
DROP POLICY IF EXISTS "rbac_pos_device_sync_read" ON public.hnm_pos_device_sync_status;
DROP POLICY IF EXISTS "rbac_pos_device_sync_write" ON public.hnm_pos_device_sync_status;
CREATE POLICY "rbac_pos_device_sync_read" ON public.hnm_pos_device_sync_status FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_pos_device_sync_write" ON public.hnm_pos_device_sync_status FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'CASHIER', 'THUNGAN']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'CASHIER', 'THUNGAN']));

DROP POLICY IF EXISTS "admin_manage_mobile_stations" ON public.hnm_mobile_stations;
DROP POLICY IF EXISTS "rbac_mobile_stations_read" ON public.hnm_mobile_stations;
DROP POLICY IF EXISTS "rbac_mobile_stations_admin_write" ON public.hnm_mobile_stations;
CREATE POLICY "rbac_mobile_stations_read" ON public.hnm_mobile_stations FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_mobile_stations_admin_write" ON public.hnm_mobile_stations FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_payroll;
DROP POLICY IF EXISTS "rbac_payroll_finance_admin" ON public.hnm_payroll;
CREATE POLICY "rbac_payroll_finance_admin" ON public.hnm_payroll FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_salary_scales;
DROP POLICY IF EXISTS "rbac_salary_scales_read" ON public.hnm_salary_scales;
DROP POLICY IF EXISTS "rbac_salary_scales_write" ON public.hnm_salary_scales;
CREATE POLICY "rbac_salary_scales_read" ON public.hnm_salary_scales FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_salary_scales_write" ON public.hnm_salary_scales FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow all for auth" ON public.hnm_attendance_locks;
DROP POLICY IF EXISTS "rbac_attendance_locks_read" ON public.hnm_attendance_locks;
DROP POLICY IF EXISTS "rbac_attendance_locks_write" ON public.hnm_attendance_locks;
CREATE POLICY "rbac_attendance_locks_read" ON public.hnm_attendance_locks FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_attendance_locks_write" ON public.hnm_attendance_locks FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow all for authenticated" ON public.hnm_hospital_invoices;
DROP POLICY IF EXISTS "rbac_hospital_invoices_read" ON public.hnm_hospital_invoices;
DROP POLICY IF EXISTS "rbac_hospital_invoices_write" ON public.hnm_hospital_invoices;
CREATE POLICY "rbac_hospital_invoices_read" ON public.hnm_hospital_invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_hospital_invoices_write" ON public.hnm_hospital_invoices FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow all for authenticated" ON public.hnm_hospital_payments;
DROP POLICY IF EXISTS "rbac_hospital_payments_read" ON public.hnm_hospital_payments;
DROP POLICY IF EXISTS "rbac_hospital_payments_write" ON public.hnm_hospital_payments;
CREATE POLICY "rbac_hospital_payments_read" ON public.hnm_hospital_payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_hospital_payments_write" ON public.hnm_hospital_payments FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow all for authenticated" ON public.hnm_supplier_payments;
DROP POLICY IF EXISTS "rbac_hnm_supplier_payments_read" ON public.hnm_supplier_payments;
DROP POLICY IF EXISTS "rbac_hnm_supplier_payments_write" ON public.hnm_supplier_payments;
CREATE POLICY "rbac_hnm_supplier_payments_read" ON public.hnm_supplier_payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_hnm_supplier_payments_write" ON public.hnm_supplier_payments FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow auth" ON public.supplier_payments;
DROP POLICY IF EXISTS "rbac_supplier_payments_write" ON public.supplier_payments;
CREATE POLICY "rbac_supplier_payments_write" ON public.supplier_payments FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_canteen_pos_reconciliations;
DROP POLICY IF EXISTS "rbac_canteen_pos_recon_read" ON public.hnm_canteen_pos_reconciliations;
DROP POLICY IF EXISTS "rbac_canteen_pos_recon_write" ON public.hnm_canteen_pos_reconciliations;
CREATE POLICY "rbac_canteen_pos_recon_read" ON public.hnm_canteen_pos_reconciliations FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_canteen_pos_recon_write" ON public.hnm_canteen_pos_reconciliations FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'CASHIER', 'THUNGAN']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'CASHIER', 'THUNGAN']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_stocktake_sessions;
DROP POLICY IF EXISTS "rbac_stocktake_sessions_read" ON public.hnm_stocktake_sessions;
DROP POLICY IF EXISTS "rbac_stocktake_sessions_write" ON public.hnm_stocktake_sessions;
CREATE POLICY "rbac_stocktake_sessions_read" ON public.hnm_stocktake_sessions FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_stocktake_sessions_write" ON public.hnm_stocktake_sessions FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'QA']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'QA']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_stocktake_lines;
DROP POLICY IF EXISTS "rbac_stocktake_lines_read" ON public.hnm_stocktake_lines;
DROP POLICY IF EXISTS "rbac_stocktake_lines_write" ON public.hnm_stocktake_lines;
CREATE POLICY "rbac_stocktake_lines_read" ON public.hnm_stocktake_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_stocktake_lines_write" ON public.hnm_stocktake_lines FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'QA']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'QA']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_stocktake_audit_logs;
DROP POLICY IF EXISTS "rbac_stocktake_audit_read" ON public.hnm_stocktake_audit_logs;
DROP POLICY IF EXISTS "rbac_stocktake_audit_insert" ON public.hnm_stocktake_audit_logs;
CREATE POLICY "rbac_stocktake_audit_read" ON public.hnm_stocktake_audit_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "rbac_stocktake_audit_insert" ON public.hnm_stocktake_audit_logs FOR INSERT TO authenticated
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'QA']));

DROP POLICY IF EXISTS "Allow auth" ON public.hnm_audit_logs;
DROP POLICY IF EXISTS "rbac_hnm_audit_logs_insert" ON public.hnm_audit_logs;
CREATE POLICY "rbac_hnm_audit_logs_insert" ON public.hnm_audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- ---------------------------------------------------------------------
-- PHẦN 3: CHỐT QUYỀN hnm_products
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow auth" ON public.hnm_products;
DROP POLICY IF EXISTS "rbac_hnm_products_read" ON public.hnm_products;
DROP POLICY IF EXISTS "rbac_hnm_products_write" ON public.hnm_products;

CREATE POLICY "rbac_hnm_products_read"
  ON public.hnm_products FOR SELECT TO authenticated USING (true);

CREATE POLICY "rbac_hnm_products_write"
  ON public.hnm_products FOR ALL TO authenticated
  USING (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'CASHIER', 'THUNGAN']))
  WITH CHECK (has_any_role(ARRAY['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'WAREHOUSE', 'KHO', 'FINANCE', 'KETOAN', 'ACCOUNTANT', 'CASHIER', 'THUNGAN']));

COMMIT;