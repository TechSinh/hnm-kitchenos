-- ⚠️ SCRIPT THỦ CÔNG — KHÔNG PHẢI MIGRATION. Đã tách khỏi supabase/migrations để `supabase db push` không tự chạy.
-- Script XÓA VẬT LÝ dữ liệu nghiệp vụ, gồm cả nhật ký ATTP/CCP và audit log (trái chính sách lưu trữ ≥ 12 tháng),
-- và bỏ qua lỗi theo từng bảng nên có thể xóa dở dang. Chỉ chạy khi đã sao lưu, thử khôi phục và có phê duyệt.
-- Dọn dữ liệu nghiệp vụ / giao dịch / log trên phần mềm (giữ nguyên tài khoản & danh mục nền).
-- Các bảng được GIỮ LẠI:
--   Tài khoản / nhân sự / kỹ năng / hợp đồng lao động:
--     hnm_kitchen_staff_accounts, employees, hnm_employees, employee_skills, employment_contracts
--   Danh mục món / định mức / thực đơn / chế độ ăn / đơn vị / kho-trạm:
--     hnm_ingredients, dishes, hnm_dishes, dish_bom_items, dish_bom_versions,
--     hnm_dish_bom, hnm_dish_boms, hnm_bom_versions, hnm_diet_catalog, hnm_diet_bom_items,
--     hnm_diets, hnm_menus, hnm_menu_items, hnm_daily_menus, hnm_menu_forecast,
--     departments, hnm_departments, branches, hnm_mobile_stations, hnm_kpi_definitions,
--     hnm_contracts, contracts, hnm_contract_addenda, confidential_supplier_contracts,
--     hnm_ingredient_mappings, hnm_ingredient_prices, document_folders, document_sequences, hnm_document_sequences

BEGIN;

DO $$
DECLARE
  v_tables text[] := ARRAY[
    -- 1. PO & đặt hàng nguyên vật liệu
    'hnm_po_items',
    'hnm_purchase_order_items',
    'hnm_purchase_orders',
    'hnm_ingredient_requisitions',

    -- 2. Lô hàng, xuất/nhập kho, FEFO, kiểm kê
    'fefo_export_allocations',
    'fefo_export_requests',
    'hnm_batch_ingredients',
    'hnm_batch_movements',
    'hnm_batches',
    'hnm_inventory_batches',
    'hnm_inventory_transactions',

    -- 3. Sản xuất bữa ăn, chia suất, giao nhận, hóa đơn & thanh toán viện
    'hnm_delivery_batch_lines',
    'hnm_delivery_batches',
    'hnm_delivery_couriers',
    'hnm_handover_slips',
    'hnm_meal_distributions',
    'hnm_meal_adjustments',
    'hnm_meal_samples',
    'hnm_leftover_meals',
    'hnm_distribution_history',
    'hnm_distribution_logs',
    'hnm_hospital_invoice_items',
    'hnm_hospital_invoices',
    'hnm_hospital_payments',

    -- 4. Căng tin & POS
    'hnm_canteen_pos_reconciliations',
    'hnm_canteen_shifts',
    'hnm_canteen_milestones',

    -- 5. An toàn thực phẩm, CCP, sự cố & CSAT
    'ccp_soft_gate_overrides',
    'hnm_cooking_ccp_logs',
    'hnm_ccp_logs',
    'hnm_food_safety_incident_updates',
    'hnm_food_safety_incidents',
    'hnm_food_safety_alerts',
    'hnm_food_safety_logs',
    'hnm_food_testing_logs',
    'hnm_incidents',
    'hnm_csat_corrections',
    'hnm_csat_actions',
    'hnm_csat_surveys',
    'hnm_aidet_evaluations',

    -- 6. Chi phí, công nợ, khóa sổ kỳ kế toán
    'daily_operating_costs',
    'hnm_food_cost_actions',
    'hnm_food_cost_rca_submissions',
    'hnm_food_cost_reports',
    'accounting_locks',
    'accounting_periods',

    -- 7. Chấm công, tăng ca, KPI, kỷ luật, tuyển dụng, phê duyệt, công văn, tài liệu, báo cáo
    'hnm_attendance_locks',
    'hnm_attendance_logs',
    'hnm_attendance',
    'hnm_overtime_requests',
    'hnm_kpi_employee_scores',
    'hnm_kpi_incidents',
    'hnm_kpi_sla_evaluations',
    'hnm_kpi_periods',
    'hnm_bonus_payouts',
    'hnm_bonus_fund_audit',
    'hnm_disciplinary_actions',
    'hnm_candidates',
    'hnm_approval_requests',
    'hnm_correspondences',
    'document_lines',
    'document_metadata',
    'documents',
    'hnm_documents_repository',
    'hnm_management_report_changes',
    'hnm_management_reports',

    -- 8. Nhật ký kiểm toán (nếu bảng phân vùng như audit_logs_default không xóa trực tiếp được sẽ bỏ qua an toàn)
    'hnm_audit_logs',
    'audit_logs'
  ];
  v_tbl text;
BEGIN
  FOREACH v_tbl IN ARRAY v_tables
  LOOP
    IF to_regclass(format('public.%I', v_tbl)) IS NOT NULL THEN
      BEGIN
        EXECUTE format('DELETE FROM public.%I;', v_tbl);
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Bo qua bang % do rang buoc: %', v_tbl, SQLERRM;
      END;
    END IF;
  END LOOP;
END $$;

COMMIT;