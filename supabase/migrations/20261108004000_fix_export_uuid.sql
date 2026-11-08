drop function if exists public.fn_process_export(text, date, text, text, jsonb);

create function public.fn_process_export(
  p_export_code text,
  p_export_date date,
  p_export_type text,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_export_id uuid;
  v_item jsonb;
  v_ingredient_id uuid;
  v_quantity numeric;
  v_remaining numeric;
  v_batch record;
  v_available numeric;
  v_taken numeric;
  v_export_value numeric := 0;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    begin
      v_ingredient_id := nullif(v_item->>'ingredient_id', '')::uuid;
    exception when invalid_text_representation then
      raise exception 'Nguyên liệu không hợp lệ';
    end;
    v_quantity := nullif(v_item->>'quantity', '')::numeric;
    if v_ingredient_id is null or coalesce(v_quantity, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng không hợp lệ';
    end if;
    select coalesce(sum(qty), 0) into v_available
    from public.inventory_batches
    where ingredient_id = v_ingredient_id
      and qty > 0
      and (expiry_date is null or expiry_date >= p_export_date);
    if v_available < v_quantity then
      raise exception 'Không đủ tồn khả dụng FEFO cho nguyên liệu %', v_ingredient_id;
    end if;
  end loop;

  insert into public.stock_exports (
    export_code, export_date, export_type, notes, items, created_by, total_value
  ) values (
    p_export_code, p_export_date, p_export_type, p_notes, p_items, auth.uid(), 0
  ) returning export_id into v_export_id;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_remaining := nullif(v_item->>'quantity', '')::numeric;
    for v_batch in
      select id, qty, coalesce(unit_cost, 0) unit_cost
      from public.inventory_batches
      where ingredient_id = v_ingredient_id
        and qty > 0
        and (expiry_date is null or expiry_date >= p_export_date)
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;
      v_taken := least(v_remaining, v_batch.qty);
      v_export_value := v_export_value + v_taken * v_batch.unit_cost;
      update public.inventory_batches
      set qty = qty - v_taken
      where id = v_batch.id;
      v_remaining := v_remaining - v_taken;
    end loop;

    update public.ingredients
    set stock_quantity = greatest(coalesce(stock_quantity, 0) - nullif(v_item->>'quantity', '')::numeric, 0)
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.stock_exports
  set total_value = v_export_value
  where export_id = v_export_id;

  return v_export_id;
end;
$$;

revoke execute on function public.fn_process_export(text, date, text, text, jsonb) from public;
grant execute on function public.fn_process_export(text, date, text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';
