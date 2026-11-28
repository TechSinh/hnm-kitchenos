drop function if exists public.fn_receive_purchase_order(uuid, jsonb);

create function public.fn_receive_purchase_order(
  p_po_id uuid,
  p_received_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_id uuid;
  v_item jsonb;
  v_ingredient_id text;
  v_qty numeric;
  v_batch_code text;
  v_expiry_date date;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;

  select po_id into v_po_id
  from public.purchase_orders
  where po_id = p_po_id
  for update;

  if v_po_id is null then
    raise exception 'Không tìm thấy đơn mua hàng';
  end if;
  if not exists (
    select 1 from public.purchase_orders
    where po_id = v_po_id and status = 'SENT'
  ) then
    raise exception 'Đơn mua hàng không ở trạng thái chờ nhận';
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_received_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_qty := nullif(v_item->>'qty', '')::numeric;
    v_batch_code := nullif(trim(v_item->>'batch_code'), '');
    v_expiry_date := nullif(v_item->>'expiry_date', '')::date;

    if v_ingredient_id is null or coalesce(v_qty, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng thực nhận không hợp lệ';
    end if;
    if v_batch_code is null or v_expiry_date is null then
      raise exception 'Phải khai báo mã lô và hạn sử dụng';
    end if;
    if not exists (
      select 1 from public.purchase_order_details
      where po_id = v_po_id and ingredient_id = v_ingredient_id
    ) then
      raise exception 'Nguyên liệu không thuộc đơn mua hàng';
    end if;

    insert into public.inventory_batches (
      batch_code, ingredient_id, qty, expiry_date, unit_cost, received_at
    )
    select
      v_batch_code,
      v_ingredient_id,
      v_qty,
      v_expiry_date,
      coalesce(pod.unit_price, 0),
      now()
    from public.purchase_order_details pod
    where pod.po_id = v_po_id and pod.ingredient_id = v_ingredient_id
    limit 1;

    update public.ingredients
    set stock_quantity = coalesce(stock_quantity, 0) + v_qty,
        standard_price = coalesce((
          select pod.unit_price
          from public.purchase_order_details pod
          where pod.po_id = v_po_id and pod.ingredient_id = v_ingredient_id
          limit 1
        ), standard_price),
        updated_at = now()
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.purchase_orders
  set status = 'RECEIVED'
  where po_id = v_po_id;

  return v_po_id;
end;
$$;

revoke execute on function public.fn_receive_purchase_order(uuid, jsonb) from public;
grant execute on function public.fn_receive_purchase_order(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
