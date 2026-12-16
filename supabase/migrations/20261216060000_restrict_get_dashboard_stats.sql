-- Chặn lộ doanh thu/giá vốn qua get_dashboard_stats(date, date): security definer, authenticated gọi được, không kiểm vai
-- (kiểm trên production 2026-12-16; giao diện KHÔNG gọi hàm này, chỉ get_dashboard_stats_v2). Phần tiếp của 20261216050000.
-- Giữ nguyên kiểu trả về jsonb, search_path, quyền execute (CREATE OR REPLACE giữ ACL).

begin;

CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_start_date date, p_end_date date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_revenue_pos NUMERIC := 0;
  v_revenue_clinical NUMERIC := 0;
  v_revenue_b2b NUMERIC := 0;
  v_cogs NUMERIC := 0;
  v_opex NUMERIC := 0;
  v_payroll NUMERIC := 0;
  v_meals_count INT := 0;
  v_total_revenue NUMERIC := 0;
  v_net_profit NUMERIC := 0;
  v_food_cost_percent NUMERIC := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']) THEN
    RAISE EXCEPTION 'Không có quyền xem số liệu tổng quan' USING ERRCODE = '42501';
  END IF;

  -- 1. Doanh thu POS
  SELECT COALESCE(SUM(total_gross_amount), 0) INTO v_revenue_pos
  FROM public.sales_transactions 
  WHERE UPPER(status) NOT IN ('CANCELLED', 'VOID', 'DRAFT', 'HUY')
    AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_start_date AND p_end_date;

  -- 2. Doanh thu Bệnh lý
  SELECT COALESCE(SUM(total_price), 0), COUNT(id) INTO v_revenue_clinical, v_meals_count
  FROM public.hnm_therapeutic_orders 
  WHERE UPPER(status) NOT IN ('CANCELLED', 'VOID', 'DRAFT', 'HUY')
    AND order_date BETWEEN p_start_date AND p_end_date;

  -- 3. Doanh thu B2B (Hóa đơn xuất cho Bệnh viện)
  SELECT COALESCE(SUM(total_amount), 0) INTO v_revenue_b2b
  FROM public.hnm_hospital_invoices
  WHERE invoice_date BETWEEN p_start_date AND p_end_date 
    AND status != 'DRAFT';

  -- 4. Giá vốn (COGS)
  SELECT COALESCE(SUM(total_value), 0) INTO v_cogs
  FROM public.stock_exports 
  WHERE export_date BETWEEN p_start_date AND p_end_date;

  v_opex := 0;
  v_payroll := 0;

  -- Tổng doanh thu = POS + Bệnh lý + Hóa đơn B2B
  v_total_revenue := v_revenue_pos + v_revenue_clinical + v_revenue_b2b;
  v_food_cost_percent := CASE WHEN v_total_revenue > 0 THEN (v_cogs / v_total_revenue) * 100 ELSE 0 END;
  v_net_profit := v_total_revenue - v_cogs - v_opex - v_payroll;

  RETURN jsonb_build_object(
    'revenueToday', v_total_revenue,
    'foodCostPercent', v_food_cost_percent,
    'netProfitToday', v_net_profit,
    'mealsToday', v_meals_count
  );
END;
$function$;

commit;
