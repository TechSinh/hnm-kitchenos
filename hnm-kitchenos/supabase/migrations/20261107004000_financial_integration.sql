alter table public.stock_exports add column if not exists total_value numeric(14,2) not null default 0;
alter table public.production_batches add column if not exists estimated_cost numeric(14,2) not null default 0;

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
  v_closing_stock numeric := 0;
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
    'closing_stock_value', v_closing_stock,
    'net_profit', v_pos_revenue + v_clinical_revenue - v_export_cogs - v_production_cost
  );
end;
$$;

revoke execute on function public.fn_financial_summary(date) from public;
grant execute on function public.fn_financial_summary(date) to authenticated;

notify pgrst, 'reload schema';
