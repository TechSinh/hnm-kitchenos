-- Chuẩn hóa mã kho tại RPC công khai để nâng cấp cả các bản FEFO đã triển khai.
create or replace function public.fn_process_export_fefo_v2(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare normalized_warehouses text[];
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'WAREHOUSE') then
    raise exception 'Không có quyền xuất kho FEFO';
  end if;
  if coalesce(cardinality(p_warehouses), 0) = 0 or cardinality(p_warehouses) > 20
    or exists (select 1 from unnest(p_warehouses) w where w is null or btrim(w) = '') then
    raise exception 'Phải chỉ định các kho xuất hợp lệ';
  end if;
  select array_agg(coalesce(c.warehouse_name, btrim(w)) order by position)
    into normalized_warehouses
    from unnest(p_warehouses) with ordinality as input(w, position)
    left join public.warehouse_catalog c on c.code = btrim(w);
  return public.fn_process_export_fefo_internal(
    p_idempotency_key, p_export_code, p_export_date, p_export_type, p_notes, p_items, normalized_warehouses
  );
end $$;
revoke all on function public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[]) from public, anon;
grant execute on function public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[]) to authenticated;
notify pgrst, 'reload schema';
