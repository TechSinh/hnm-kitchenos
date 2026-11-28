create function public.fn_management_waste_summary(p_start date, p_end date)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được xem tổng hợp hao hụt';
  end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end)
    or p_end < p_start or p_end - p_start > 30 then
    raise exception 'Khoảng báo cáo không hợp lệ';
  end if;
  select jsonb_build_object(
    'total_records', count(*),
    'converted_records', count(*) filter (where unit_key in ('kg','g') and quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity')),
    'excluded_records', count(*) filter (where unit_key not in ('kg','g') or unit_key is null or quantity is null or quantity <= 0 or quantity::text in ('NaN','Infinity','-Infinity')),
    'converted_kg', coalesce(sum(case when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'kg' then quantity
      when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'g' then quantity / 1000 else 0 end), 0)
  ) into result
  from (select quantity, lower(btrim(unit)) as unit_key from public.waste_records where record_date between p_start and p_end) records;
  return result;
end $$;
revoke all on function public.fn_management_waste_summary(date,date) from public, anon;
grant execute on function public.fn_management_waste_summary(date,date) to authenticated;
notify pgrst, 'reload schema';
