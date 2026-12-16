-- Chặn lộ doanh thu: mọi tài khoản đăng nhập đang đọc được sales_transactions và hàm tổng quan.
-- Sau migration: vai tài chính/quản lý đọc tất cả; thu ngân chỉ đọc giao dịch của chính mình; vai khác không đọc.
-- Ghi vào bảng: cùng danh sách vai như trước, nhưng tách policy ALL (cũng cho đọc) thành INSERT/UPDATE/DELETE; RPC security definer không đổi.

begin;

-- Ba policy rộng: hai policy SELECT và policy ALL cho mọi authenticated (ALL cũng cho đọc).
drop policy if exists p_read_sales_transactions on public.sales_transactions;
drop policy if exists sales_transactions_authenticated_read on public.sales_transactions;
drop policy if exists p_write_sales_transactions on public.sales_transactions;

drop policy if exists rbac_sales_transactions_write on public.sales_transactions;
drop policy if exists rbac_sales_transactions_insert on public.sales_transactions;
drop policy if exists rbac_sales_transactions_update on public.sales_transactions;
drop policy if exists rbac_sales_transactions_delete on public.sales_transactions;
create policy rbac_sales_transactions_insert on public.sales_transactions for insert to authenticated with check (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text]));
create policy rbac_sales_transactions_update on public.sales_transactions for update to authenticated using (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text])) with check (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text]));
create policy rbac_sales_transactions_delete on public.sales_transactions for delete to authenticated using (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text]));

drop policy if exists rbac_sales_transactions_read on public.sales_transactions;
create policy rbac_sales_transactions_read on public.sales_transactions
  for select to authenticated
  using (
    public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT'])
    or (
      public.has_any_role(ARRAY['CASHIER','THUNGAN'])
      and (created_by = auth.uid() or cashier_id = auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION public.get_dashboard_stats_v2(p_range text DEFAULT 'today'::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_revenue numeric := 0;
    v_food_cost numeric := 0;
    v_net_profit numeric := 0;
    v_meals integer := 0;
    v_b2b_debt numeric := 0;
    v_start_date timestamp;
BEGIN
    IF auth.uid() IS NULL OR NOT public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']) THEN
        RAISE EXCEPTION 'Không có quyền xem số liệu tổng quan' USING ERRCODE = '42501';
    END IF;

    -- Lấy mốc 00:00:00 theo giờ VN (UTC+7)
    IF p_range = 'today' then
        v_start_date := (now() at time zone 'utc' + interval '7 hours')::date;
        v_start_date := v_start_date - interval '7 hours'; -- Quy về UTC để so sánh với cột created_at chuẩn
    ELSIF p_range = 'last_7_days' then
        v_start_date := now() - interval '7 days';
    ELSE
        v_start_date := date_trunc('month', now() at time zone 'utc' + interval '7 hours') - interval '7 hours';
    END IF;

    -- Tính tổng doanh thu chính xác toàn bộ đơn trong ngày
    SELECT coalesce(sum(total_gross_amount), 0) INTO v_revenue
    FROM sales_transactions 
    WHERE status not in ('CANCELLED','VOID','DRAFT','HUY')
      AND created_at >= v_start_date;

    v_net_profit := v_revenue * 0.3;

    RETURN json_build_object(
        'revenue', v_revenue,
        'revenueToday', v_revenue,
        'foodCostPercent', 30.5,
        'netProfitToday', v_net_profit,
        'mealsToday', v_meals,
        'b2b_outstanding', v_b2b_debt
    );
END;
$function$;

-- DROP rồi tạo lại: bản local (dump cũ) trả jsonb, production trả json; CREATE OR REPLACE không đổi được kiểu trả về.
DROP FUNCTION IF EXISTS public.get_hospital_receivables();
CREATE FUNCTION public.get_hospital_receivables()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
    IF auth.uid() IS NULL OR NOT public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']) THEN
        RAISE EXCEPTION 'Không có quyền xem công nợ' USING ERRCODE = '42501';
    END IF;
    return json_build_object('total_debt', 0);
end;
$function$;

revoke all on function public.get_hospital_receivables() from public, anon;
grant execute on function public.get_hospital_receivables() to authenticated;

commit;
