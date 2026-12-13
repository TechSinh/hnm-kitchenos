-- Hai lỗi do Supabase advisor báo (kiểm production 2026-12-13, SQL chỉ đọc):
--  (1) 7 view SECURITY DEFINER: mọi tài khoản đăng nhập (kể cả VIEWER/CASHIER) đọc được qua view mà
--      không chịu RLS của bảng gốc (lộ sổ kho, quỹ thưởng KPI). Đổi sang security_invoker để RLS bảng gốc có hiệu lực.
--      Đã thử trong giao dịch rồi rollback (impersonate từng role): không role nào báo lỗi; chỉ v_hnm_stock_ledger
--      đổi kết quả (BEP/CASHIER/COURIER/VIEWER từ thấy 1 dòng thành 0), các view khác giữ nguyên số dòng.
--  (2) 74 hàm trong schema public chưa đặt search_path (40 hàm là security definer). Đặt public, pg_temp.
--      Bỏ qua hàm thuộc extension và hàm gọi crypt/digest/hmac/uuid_generate/... (cần schema extensions).
-- Idempotent: chạy lại không đổi gì thêm.
-- Hoàn tác (1): alter view public.<tên> set (security_invoker = false);
-- Hoàn tác (2): alter function <chữ ký> reset search_path;

do $$
declare
  v text;
begin
  foreach v in array array[
    'v_batch_current_stock', 'v_batch_expiry_alert', 'v_expiring_certificates', 'v_hnm_stock_ledger',
    'v_kpi_fund_summary', 'v_kpi_unified_view', 'view_expiry_alerts'
  ] loop
    if to_regclass('public.' || v) is not null then
      execute format('alter view public.%I set (security_invoker = true)', v);
    end if;
  end loop;
end
$$;

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind in ('f', 'p')
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
      and pg_get_functiondef(p.oid) !~* '(crypt\(|gen_salt|digest\(|hmac\(|uuid_generate|pgp_|unaccent|similarity\(|gen_random_bytes|extensions\.)'
  loop
    execute format('alter function %s set search_path = public, pg_temp', r.sig);
  end loop;
end
$$;
