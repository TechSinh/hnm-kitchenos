create function public.fn_food_cost_source_summary(p_date date)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  pos_total numeric;
  clinical_total numeric;
  export_total numeric;
  export_count bigint;
  incomplete_count bigint;
  invalid_revenue_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được tổng hợp Food Cost';
  end if;
  if p_date is null or not isfinite(p_date) then raise exception 'Ngày báo cáo không hợp lệ'; end if;
  select coalesce(sum(total_gross_amount), 0), count(*) filter (where total_gross_amount is null or total_gross_amount < 0)
    into pos_total, invalid_revenue_count
    from public.sales_transactions
    where status = 'COMPLETED'
      and created_at >= (p_date::timestamp at time zone 'Asia/Ho_Chi_Minh')
      and created_at < ((p_date + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh');
  if invalid_revenue_count > 0 then raise exception 'Doanh thu POS chưa đầy đủ'; end if;
  select coalesce(sum(total_price), 0), count(*) filter (where total_price is null or total_price < 0)
    into clinical_total, invalid_revenue_count
    from public.hnm_therapeutic_orders
    where lower(coalesce(status, '')) = 'completed' and order_date = p_date;
  if invalid_revenue_count > 0 then raise exception 'Doanh thu SABL chưa đầy đủ'; end if;
  select count(*), count(*) filter (where total_value is null or total_value <= 0), sum(total_value)
    into export_count, incomplete_count, export_total
    from public.stock_exports where export_date = p_date;
  if pos_total + clinical_total <= 0 then raise exception 'Không có doanh thu hợp lệ trong ngày; không thể tính Food Cost'; end if;
  if export_count = 0 or incomplete_count > 0 then
    raise exception 'Thiếu phiếu xuất hoặc giá trị phiếu xuất chưa đầy đủ; không thể xác định giá vốn';
  end if;
  return jsonb_build_object(
    'report_date', p_date, 'pos_revenue', pos_total::text,
    'clinical_revenue', clinical_total::text, 'revenue', (pos_total + clinical_total)::text,
    'cost', export_total::text, 'export_count', export_count
  );
end $$;
revoke all on function public.fn_food_cost_source_summary(date) from public, anon;
grant execute on function public.fn_food_cost_source_summary(date) to authenticated;
notify pgrst, 'reload schema';
