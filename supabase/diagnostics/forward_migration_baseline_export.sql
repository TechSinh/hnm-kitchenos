-- CHẨN ĐOÁN CHỈ ĐỌC: chỉ đọc catalog cấu trúc, không ghi và không đọc dữ liệu nghiệp vụ.
-- Mục đích: xuất cấu trúc (cột, kiểu, NOT NULL, cột sinh, khóa chính/duy nhất) của các bảng mà migration
-- từ 20261128000001 trở đi tham chiếu, để dựng baseline cho lệnh npm run check:migrations.
-- Lưu ý: câu lệnh cố ý không chứa chuỗi DDL nào, vì SQL Editor có thể hiểu nhầm chuỗi đó là lệnh tạo bảng
-- và tự chèn thêm lệnh bật RLS. Nếu Editor vẫn hỏi về RLS thì chọn chạy mà không bật RLS.
with wanted(name) as (
  select unnest(array[
    'contracts', 'daily_operating_costs', 'departments', 'dishes', 'document_lines',
    'document_sequences', 'documents', 'employee_skills', 'employees', 'hnm_attendance_locks',
    'hnm_audit_logs', 'hnm_batch_ingredients', 'hnm_canteen_pos_reconciliations',
    'hnm_correspondences', 'hnm_diet_bom_items', 'hnm_dish_boms', 'hnm_documents_repository',
    'hnm_hospital_invoices', 'hnm_hospital_payments', 'hnm_ingredient_requisitions',
    'hnm_ingredients', 'hnm_inventory_batches', 'hnm_leftover_meals', 'hnm_menu_items',
    'hnm_mobile_stations', 'hnm_payroll', 'hnm_pos_device_credentials',
    'hnm_pos_device_sync_status', 'hnm_pos_devices', 'hnm_pos_orders', 'hnm_products',
    'hnm_purchase_orders', 'hnm_salary_scales', 'hnm_stock_issues', 'hnm_stock_receipt_items',
    'hnm_stock_receipts', 'hnm_stocktake_audit_logs', 'hnm_stocktake_lines',
    'hnm_stocktake_sessions', 'hnm_supplier_payments', 'hnm_therapeutic_orders', 'ingredients',
    'inventory_batches', 'kpi_evaluations', 'monthly_schedules', 'overtime_requests',
    'production_batches', 'products', 'sales_transactions', 'shifts', 'skills', 'stock_exports',
    'supplier_payments', 'timekeeping_logs', 'user_roles', 'violations', 'work_shifts',
    'zz_archived_purchase_order_items_20261116', 'zz_archived_purchase_orders_20261116',
    'hnm_kitchen_staff_accounts', 'hnm_production_plans', 'system_settings',
    'hnm_station_audit_logs', 'hnm_handover_slips', 'hnm_meal_samples', 'hnm_meal_adjustments',
    'hnm_surveys', 'hnm_stock_issue_items'
  ])
),
tbl as (
  select c.oid, c.relname
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  join wanted w on w.name = c.relname
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
)
select
  w.name as table_name,
  (t.oid is not null) as exists_in_db,
  (
    select jsonb_agg(
      jsonb_build_object(
        'name', a.attname,
        'type', format_type(a.atttypid, a.atttypmod),
        'builtin_type', tn.nspname = 'pg_catalog',
        'is_array', ty.typcategory = 'A',
        'not_null', a.attnotnull,
        'generated', case when a.attgenerated = 's' then pg_get_expr(d.adbin, d.adrelid) end
      )
      order by a.attnum
    )
    from pg_attribute a
    join pg_type ty on ty.oid = a.atttypid
    join pg_namespace tn on tn.oid = ty.typnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where a.attrelid = t.oid
      and a.attnum > 0
      and not a.attisdropped
  ) as columns,
  (
    select jsonb_agg(pg_get_constraintdef(con.oid) order by con.contype, con.conname)
    from pg_constraint con
    where con.conrelid = t.oid
      and con.contype in ('p', 'u')
  ) as key_constraints,
  (
    select jsonb_agg(pg_get_indexdef(i.indexrelid) order by i.indexrelid)
    from pg_index i
    where i.indrelid = t.oid
      and i.indisunique
      and not exists (select 1 from pg_constraint con where con.conindid = i.indexrelid)
  ) as extra_unique_indexes
from wanted w
left join tbl t on t.relname = w.name
order by w.name
