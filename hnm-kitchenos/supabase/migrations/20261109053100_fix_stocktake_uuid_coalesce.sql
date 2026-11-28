create or replace function public.fn_create_stocktake_draft(
  p_code text, p_date date, p_warehouse text, p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  actor uuid := auth.uid();
  session_id uuid;
  line_count integer;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO được tạo phiếu kiểm kê nháp';
  end if;
  if nullif(btrim(p_code), '') is null or length(btrim(p_code)) > 80
    or p_date is null or not isfinite(p_date)
    or nullif(btrim(p_warehouse), '') is null or length(p_warehouse) > 120
    or (p_notes is not null and length(p_notes) > 1000) then
    raise exception 'Thông tin phiếu kiểm kê không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(41, hashtext(btrim(p_code)));
  if exists (select 1 from public.hnm_stocktake_sessions where stocktake_code = btrim(p_code)) then
    raise exception 'Mã phiếu kiểm kê đã tồn tại';
  end if;

  insert into public.hnm_stocktake_sessions(stocktake_code, warehouse, stocktake_date, notes, created_by)
    values (btrim(p_code), btrim(p_warehouse), p_date, nullif(btrim(p_notes), ''), actor)
    returning id into session_id;

  -- ĐÃ SỬA LỖI TẠI ĐÂY: Ép kiểu ingredient_id::text trong hàm COALESCE
  insert into public.hnm_stocktake_lines(
    session_id, batch_id, batch_code, ingredient_id, ingredient_name, warehouse, expiry_date, unit, system_qty
  )
  select session_id, b.id, b.batch_code, b.ingredient_id::text,
    coalesce(nullif(b.name, ''), b.ingredient_id::text), nullif(to_jsonb(b)->>'warehouse', ''),
    b.expiry_date, b.unit, coalesce(b.qty, 0)
  from public.inventory_batches b
  where coalesce(nullif(to_jsonb(b)->>'warehouse', ''), '__UNASSIGNED__') = btrim(p_warehouse)
  order by b.expiry_date nulls last, b.batch_code, b.id;

  get diagnostics line_count = row_count;
  if line_count = 0 then raise exception 'Kho chưa có lô để kiểm kê; không tạo phiếu rỗng'; end if;
  return session_id;
end;
$$;