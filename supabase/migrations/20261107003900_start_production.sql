create or replace function public.fn_start_production(
  p_batch_id uuid,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_ingredient_id text;
  v_quantity numeric;
  v_available numeric;
  v_remaining numeric;
  v_batch record;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if not exists (
    select 1 from public.production_batches
    where batch_id = p_batch_id and status = 'PENDING'
  ) then
    raise exception 'Lệnh nấu không ở trạng thái chờ sơ chế';
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_quantity := nullif(v_item->>'quantity', '')::numeric;
    if v_ingredient_id is null or coalesce(v_quantity, 0) <= 0 then
      raise exception 'Định mức nguyên liệu không hợp lệ';
    end if;
    select coalesce(sum(qty), 0)
      into v_available
    from public.inventory_batches
    where ingredient_id = v_ingredient_id
      and qty > 0
      and (expiry_date is null or expiry_date >= current_date);
    if v_available < v_quantity then
      raise exception 'Nguyên liệu % không đủ tồn khả dụng FEFO', v_ingredient_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_remaining := nullif(v_item->>'quantity', '')::numeric;
    for v_batch in
      select id, qty
      from public.inventory_batches
      where ingredient_id = v_ingredient_id
        and qty > 0
        and (expiry_date is null or expiry_date >= current_date)
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;
      if v_batch.qty >= v_remaining then
        update public.inventory_batches set qty = qty - v_remaining where id = v_batch.id;
        v_remaining := 0;
      else
        v_remaining := v_remaining - v_batch.qty;
        update public.inventory_batches set qty = 0 where id = v_batch.id;
      end if;
    end loop;
    update public.ingredients
    set stock_quantity = greatest(coalesce(stock_quantity, 0) - (
      (v_item->>'quantity')::numeric
    ), 0),
    updated_at = now()
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.production_batches
  set status = 'PREPARING',
      updated_at = now()
  where batch_id = p_batch_id;

  return p_batch_id;
end;
$$;

revoke execute on function public.fn_start_production(uuid, jsonb) from public;
grant execute on function public.fn_start_production(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
