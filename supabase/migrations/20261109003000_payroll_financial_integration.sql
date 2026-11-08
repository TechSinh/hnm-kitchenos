create or replace function public.fn_financial_summary(p_report_date date default current_date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pos_revenue numeric := 0;
  v_clinical_revenue numeric := 0;
  v_export_cogs numeric := 0;
  v_production_cost numeric := 0;
  v_labor_cost numeric := 0;
  v_closing_stock numeric := 0;
  v_month_text text := to_char(p_report_date, 'YYYY-MM');
  v_days_in_month integer := extract(day from (date_trunc('month', p_report_date) + interval '1 month - 1 day'))::integer;
begin
  select coalesce(sum(total_gross_amount), 0)
  into v_pos_revenue
  from public.sales_transactions
  where status = 'COMPLETED'
    and created_at::date = p_report_date;

  select coalesce(sum(total_price), 0)
  into v_clinical_revenue
  from public.hnm_therapeutic_orders
  where lower(coalesce(status, '')) = 'completed'
    and order_date = p_report_date;

  select coalesce(sum(total_value), 0)
  into v_export_cogs
  from public.stock_exports
  where export_date = p_report_date;

  select coalesce(sum(estimated_cost), 0)
  into v_production_cost
  from public.production_batches
  where batch_date = p_report_date;

  select coalesce(sum(
    case
      when coalesce(net_salary, 0) > 0 then net_salary
      else coalesce(total_salary, 0)
    end
  ), 0) / v_days_in_month
  into v_labor_cost
  from public.hnm_payrolls
  where month_year = v_month_text
    and lower(coalesce(status, '')) <> 'cancelled';

  select coalesce(sum(qty * coalesce(unit_cost, 0)), 0)
  into v_closing_stock
  from public.inventory_batches
  where qty > 0;

  return jsonb_build_object(
    'report_date', p_report_date,
    'pos_revenue', v_pos_revenue,
    'clinical_revenue', v_clinical_revenue,
    'total_revenue', v_pos_revenue + v_clinical_revenue,
    'export_cogs', v_export_cogs,
    'production_cost', v_production_cost,
    'cogs', v_export_cogs + v_production_cost,
    'labor_cost', v_labor_cost,
    'opex', v_labor_cost,
    'closing_stock_value', v_closing_stock,
    'net_profit', v_pos_revenue + v_clinical_revenue - v_export_cogs - v_production_cost - v_labor_cost
  );
end;
$$;

create or replace function public.fn_close_daily_pl(p_date date)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gross_revenue decimal := 0;
  v_net_revenue decimal := 0;
  v_food_cost decimal := 0;
  v_labor_cost decimal := 0;
  v_utility_cost decimal := 5000000;
  v_depreciation decimal := 1850000;
  v_total_cost decimal := 0;
  v_net_profit decimal := 0;
  v_food_cost_rate decimal := 0;
  v_month_text text := to_char(p_date, 'YYYY-MM');
  v_days_in_month integer := extract(day from (date_trunc('month', p_date) + interval '1 month - 1 day'))::integer;
begin
  select coalesce(sum(total_gross_amount), 0)
  into v_gross_revenue
  from public.sales_transactions
  where status = 'COMPLETED'
    and created_at::date = p_date;

  v_net_revenue := v_gross_revenue;

  select coalesce(sum(total_value), 0) + coalesce(sum(estimated_cost), 0)
  into v_food_cost
  from public.production_batches
  where batch_date = p_date;

  select coalesce(sum(
    case
      when coalesce(net_salary, 0) > 0 then net_salary
      else coalesce(total_salary, 0)
    end
  ), 0) / v_days_in_month
  into v_labor_cost
  from public.hnm_payrolls
  where month_year = v_month_text
    and lower(coalesce(status, '')) <> 'cancelled';

  if v_food_cost = 0 and v_net_revenue > 0 then
    v_food_cost := v_net_revenue * 0.49;
    v_food_cost_rate := 49;
  else
    if v_net_revenue > 0 then
      v_food_cost_rate := v_food_cost / v_net_revenue * 100;
    end if;
  end if;

  v_total_cost := v_food_cost + v_labor_cost + v_utility_cost + v_depreciation;
  v_net_profit := v_net_revenue - v_total_cost;

  return json_build_object(
    'date', p_date,
    'gross_revenue', v_gross_revenue,
    'net_revenue', v_net_revenue,
    'food_cost', v_food_cost,
    'food_cost_rate', v_food_cost_rate,
    'labor_cost', v_labor_cost,
    'utility_cost', v_utility_cost,
    'depreciation', v_depreciation,
    'total_cost', v_total_cost,
    'net_profit', v_net_profit
  );
end;
$$;

grant execute on function public.fn_financial_summary(date) to authenticated;
grant execute on function public.fn_close_daily_pl(date) to authenticated;
