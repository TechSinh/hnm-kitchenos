-- HOÀN TÁC 20261216050000: trả lại 3 policy rộng và hai hàm không kiểm vai (tức là LỘ doanh thu lại). Chạy tay, kiểm trước.
begin;

drop policy if exists rbac_sales_transactions_read on public.sales_transactions;
drop policy if exists rbac_sales_transactions_insert on public.sales_transactions;
drop policy if exists rbac_sales_transactions_update on public.sales_transactions;
drop policy if exists rbac_sales_transactions_delete on public.sales_transactions;
create policy rbac_sales_transactions_write on public.sales_transactions for all to authenticated using (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text]));
create policy p_read_sales_transactions on public.sales_transactions for select to authenticated using ((select auth.role()) = 'authenticated');
create policy p_write_sales_transactions on public.sales_transactions for all to authenticated using ((select auth.role()) = 'authenticated');
create policy sales_transactions_authenticated_read on public.sales_transactions for select to authenticated using (true);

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
    IF p_range = 'today' then
        v_start_date := (now() at time zone 'utc' + interval '7 hours')::date;
        v_start_date := v_start_date - interval '7 hours';
    ELSIF p_range = 'last_7_days' then
        v_start_date := now() - interval '7 days';
    ELSE
        v_start_date := date_trunc('month', now() at time zone 'utc' + interval '7 hours') - interval '7 hours';
    END IF;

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
    return json_build_object('total_debt', 0);
end;
$function$;

revoke all on function public.get_hospital_receivables() from public, anon;
grant execute on function public.get_hospital_receivables() to authenticated;

commit;
