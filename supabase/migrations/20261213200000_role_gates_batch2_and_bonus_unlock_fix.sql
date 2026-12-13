-- Đợt 2 của việc rà hàm security definer (tiếp 20261213190000). Phát hiện khi đọc thân hàm trên production 2026-12-13:
--  * fn_bonus_fund_unlock: kiểm quyền bằng `current_user` (trong hàm security definer luôn là chủ hàm = postgres nên điều kiện
--    "v_user NOT IN ('postgres',...)" không bao giờ đúng) và vai trò còn lấy từ tham số p_force_role do người gọi tự điền.
--    Kết quả: bất kỳ tài khoản đăng nhập nào cũng mở khóa được quỹ thưởng TL.04. Sửa: chỉ ADMIN (cổng has_any_role đặt đầu hàm).
--  * Các hàm chỉ kiểm auth.uid() (đăng nhập) mà ghi tiền/kho/công thức, hoặc đọc số liệu tài chính không kiểm vai trò.
-- Đối chiếu nơi gọi trước khi sửa (src, supabase/functions, thân hàm khác trong DB):
--  (A) Không ai gọi -> thu hồi quyền: calculate_kpi_payroll, fn_financial_summary, fn_adjust_inventory.
--  (B) Có giao diện gọi -> chèn cổng has_any_role ngay sau BEGIN, vai trò khớp route của màn gọi.
--      LƯU Ý: fn_issue_ingredient_batch được fn_backflush_shift_inventory (đóng ca của CASHIER) gọi nội bộ và has_any_role
--      đọc auth.uid() của người gọi ngoài, nên bộ vai trò của nó gồm cả CASHIER; thiếu CASHIER sẽ làm hỏng đóng ca.
-- Idempotent: hàm đã có has_any_role thì bỏ qua (riêng fn_bonus_fund_unlock vẫn kiểm bằng nội dung cổng ADMIN-only).
-- Hoàn tác (A): grant execute on function <chữ ký> to authenticated;
-- Hoàn tác (B): create or replace lại hàm không có dòng "if not public.has_any_role(...)" ngay sau BEGIN.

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
      and p.proname in ('calculate_kpi_payroll', 'fn_financial_summary', 'fn_adjust_inventory')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;

  -- (B) chèn cổng vai trò
  for r in
    select p.oid, p.proname, v.grp
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join (values
      ('fn_bonus_fund_settle', 'HR'), ('fn_kpi_calculate_employee_score', 'HR'),
      ('fn_get_finance_overview', 'HR'), ('fn_get_finance_trend', 'HR'),
      ('fn_bonus_fund_unlock', 'ADM'),
      ('fn_transfer_stock', 'WH'), ('fn_save_stocktake_counts', 'WH'),
      ('fn_issue_ingredient_batch', 'ISS'),
      ('fn_approve_dish_bom', 'OPS'), ('fn_create_dish_bom', 'OPS'),
      ('fn_update_dish_pricing', 'PRC')
    ) as v(name, grp) on v.name = p.proname
    where n.nspname = 'public' and p.prokind = 'f'
  loop
    def := pg_get_functiondef(r.oid);
    continue when def ilike '%has_any_role%';

    roles := case r.grp
      when 'HR'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']
      when 'ADM' then array['ADMIN','QUẢN TRỊ VIÊN']
      when 'WH'  then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','WAREHOUSE','FINANCE','KETOAN','ACCOUNTANT']
      when 'ISS' then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','WAREHOUSE','FINANCE','KETOAN','ACCOUNTANT','CASHIER']
      when 'OPS' then array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','BEP','CHEF','QA','FINANCE','KETOAN','ACCOUNTANT']
      else            array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','BEP','CHEF','QA']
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
