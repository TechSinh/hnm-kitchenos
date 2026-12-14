-- Đợt 3 của việc rà hàm security definer (tiếp 20261213190000, 20261213200000), production 2026-12-13.
-- Các hàm ở đây chỉ kiểm auth.uid() (đã đăng nhập) hoặc không kiểm gì, nên mọi tài khoản (kể cả VIEWER) gọi thẳng được qua API:
-- nhập kho theo PO, tạo PO thiếu hụt, phân bổ/xuất kho theo phiếu lĩnh, ghi hao hụt/sản xuất/CCP, thanh toán POS siêu thị,
-- và nhiều hàm đọc báo cáo kho/tài chính/truy xuất. Hàm lõi _fn_receive_purchase_order_core và _fn_create_po_from_deficit_core
-- không có cổng (không ai gọi trực tiếp, authenticated đã không có quyền), nên cổng phải đặt ở hàm bọc.
-- Đối chiếu nơi gọi (src, supabase/functions, thân hàm khác): không hàm DB nào gọi tới nhóm (B) ngoài hàm đã nêu (fn_create_issues_from_allocation
-- gọi fn_issue_ingredient_batch, bộ vai trò kho của hai hàm này chồng khớp); không trigger nào dùng.
--  (A) Không ai gọi -> thu hồi quyền: fn_record_waste, ensure_waste_product, fn_get_traceability, fn_trace_ingredient_history,
--      fn_suggest_auto_po, fn_validate_bom_requisition_readiness, calculate_po_demand, check_supplier_compliance
--      (check_supplier_compliance chỉ được trigger_check_supplier_compliance_on_po gọi nội bộ dưới quyền chủ hàm nên không ảnh hưởng).
--  (B) Có giao diện gọi -> cổng has_any_role ngay sau BEGIN, vai trò khớp route của màn gọi (App.tsx / menuConfig.ts).
-- Đợt này chưa gắn cổng cho 3 hàm đọc truy xuất viết bằng ngôn ngữ SQL (fn_recall_candidates, fn_trace_backward, fn_trace_forward):
-- thân hàm không có BEGIN để chèn cổng, và chúng chỉ trả dữ liệu lô/phiếu giao (không tiền, không ghi). Muốn gắn thì viết lại thành plpgsql.
-- fn_prepare_therapeutic_orders_bom_fefo (SQL thuần) được bảo vệ gián tiếp vì chỉ gọi fn_update_therapeutic_order_status (đã gắn cổng B1).
-- Chủ ý KHÔNG đụng: fn_create_pos_transaction_device (xác thực bằng bí mật thiết bị), fn_agent_read_attendance_lock_status
-- (được edge function gemini-analyze và bảng AI ở dashboard dùng, cần xem riêng), fn_create_approval_request (ai cũng tạo được đề xuất, có bước duyệt).
-- Idempotent: hàm đã có has_any_role thì bỏ qua. Hoàn tác như 20261213190000.

do $$
declare
  r record;
  def text;
  new_def text;
  roles text[];
begin
  -- (A)
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('fn_record_waste', 'ensure_waste_product', 'fn_get_traceability', 'fn_trace_ingredient_history',
                        'fn_suggest_auto_po', 'fn_validate_bom_requisition_readiness', 'calculate_po_demand',
                        'check_supplier_compliance')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;

  -- (B)
  for r in
    select p.oid, p.proname, v.grp
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join (values
      ('fn_receive_purchase_order', 'WH'), ('fn_create_po_from_deficit', 'WH'), ('fn_allocate_requisitions', 'WH'),
      ('fn_create_issues_from_allocation', 'WH'), ('fn_get_inventory_dashboard', 'WH'), ('fn_get_inventory_nxt', 'WH'),
      ('fn_get_kitchen_cost_report', 'HR'), ('fn_get_top_waste_items', 'HR'),
      ('fn_process_waste', 'KT'), ('calculate_material_requisition', 'KT'),
      ('fn_update_therapeutic_order_status', 'B1'), ('fn_update_therapeutic_order_status_without_export', 'B1'),
      ('fn_record_kitchen_production', 'OPS'),
      ('fn_record_ccp_log', 'QAS'),
      ('fn_upsert_menu_forecast', 'PRC'), ('fn_get_food_cost_snapshot', 'PRC'), ('fn_get_forecast_ingredient_need', 'PRC'),
      ('fn_checkout_mart_pos', 'POSW'),
      ('trace_batch_origin', 'TRC')
    ) as v(name, grp) on v.name = p.proname
    where n.nspname = 'public' and p.prokind = 'f'
  loop
    def := pg_get_functiondef(r.oid);
    continue when def ilike '%has_any_role%';

    roles := case r.grp
      when 'HR'   then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']
      when 'WH'   then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','WAREHOUSE','FINANCE','KETOAN','ACCOUNTANT']
      when 'KT'   then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','BEP','CHEF','QA','COURIER','FINANCE','KETOAN','ACCOUNTANT']
      when 'OPS'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','BEP','CHEF','QA','FINANCE','KETOAN','ACCOUNTANT']
      when 'QAS'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','QA','CHEF','BEP']
      when 'PRC'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','BEP','CHEF','QA']
      when 'POSW' then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER','KHO','WAREHOUSE']
      else             array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','WAREHOUSE','BEP','CHEF','QA']
    end;

    new_def := regexp_replace(
      def,
      '\mbegin\M',
      format(E'BEGIN\n  if not public.has_any_role(%L::text[]) then raise exception ''Không đủ quyền'' using errcode = ''42501''; end if;', roles),
      'i'
    );
    if new_def = def then
      raise exception 'Không chèn được cổng vai trò vào %', r.proname;
    end if;
    execute new_def;
  end loop;
end
$$;
