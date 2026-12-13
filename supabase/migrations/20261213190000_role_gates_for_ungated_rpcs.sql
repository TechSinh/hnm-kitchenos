-- Rà 183 hàm security definer mà authenticated gọi được (production 2026-12-13, SQL chỉ đọc): 29 hàm vừa không kiểm
-- vai trò, vừa không kiểm auth.uid(), vừa ghi dữ liệu. Mọi tài khoản đăng nhập (VIEWER, CASHIER...) gọi thẳng được qua API
-- (vd. tính bảng lương, ghi đè lương nhân sự, tính quỹ thưởng, hủy phiếu xuất kho, đổi trạng thái PO).
-- Đối chiếu nơi gọi (src, supabase/functions, tests, scripts, qa, thân hàm khác, trigger):
--  (A) 5 hàm KHÔNG có nơi nào gọi -> thu hồi quyền gọi (không xóa hàm, hoàn tác dễ).
--  (B) 10 hàm đang được giao diện dùng -> chèn cổng has_any_role ngay sau BEGIN, bộ vai trò khớp route của màn gọi
--      (App.tsx / menuConfig.ts), kèm bí danh (QUẢN TRỊ VIÊN, CHUTICH, ACCOUNTANT, KETOAN, KHO, BEP...) như has_any_role đang so sánh thô.
-- Chủ ý KHÔNG đụng: verify_and_confirm_ward_handover / confirm_ward_handover (luồng PIN ngoài hiện trường, cần thiết kế riêng),
-- fn_station_login_pin / fn_station_logout / fn_verify_meal_sample_stage (kiosk, đã có phiên/PIN), fn_next_doc_seq (hàm trợ giúp của trigger).
-- Idempotent: hàm đã có has_any_role thì bỏ qua; thu hồi quyền chạy lại không đổi gì.
-- Hoàn tác (A): grant execute on function <chữ ký> to authenticated;
-- Hoàn tác (B): create or replace lại hàm không có dòng "if not public.has_any_role(...)" ngay sau BEGIN (bản gốc xem pg_get_functiondef trước migration).

do $$
declare
  r record;
  def text;
  new_def text;
  roles text[];
begin
  -- (A) hàm không ai gọi
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('fn_calculate_monthly_payroll', 'fn_update_po_status', 'record_ccp_and_complete_dish',
                        'link_real_batch_to_production', 'fn_canonicalize_dish_bom')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;

  -- (B) hàm đang dùng: chèn cổng vai trò
  for r in
    select p.oid, p.proname, v.grp
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join (values
      ('fn_bonus_fund_calculate', 'HR'), ('fn_kpi_sync_from_legacy', 'HR'), ('sync_staff_profiles', 'HR'),
      ('fn_generate_hospital_monthly_invoice', 'HR'),
      ('fn_cancel_stock_issue', 'WH'), ('fn_create_stocktake_draft', 'WH'), ('fn_generate_po_draft', 'WH'),
      ('fn_archive_waste', 'KT'), ('fn_revise_waste_quantity', 'KT'),
      ('fn_backflush_shift_inventory', 'POS')
    ) as v(name, grp) on v.name = p.proname
    where n.nspname = 'public' and p.prokind = 'f'
  loop
    def := pg_get_functiondef(r.oid);
    continue when def ilike '%has_any_role%';

    roles := case r.grp
      when 'HR'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']
      when 'WH'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','WAREHOUSE','FINANCE','KETOAN','ACCOUNTANT']
      when 'KT'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','BEP','CHEF','QA','COURIER','FINANCE','KETOAN','ACCOUNTANT']
      else            array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER']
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
