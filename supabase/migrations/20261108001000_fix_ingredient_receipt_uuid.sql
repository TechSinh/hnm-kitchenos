drop function if exists public.fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamptz);

create function public.fn_receive_ingredient_batch(
  p_ingredient_id uuid,
  p_batch_code text default null,
  p_quantity numeric default null,
  p_expiry_date date default null,
  p_unit_cost numeric default 0,
  p_received_at timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_id uuid;
  v_code text;
  v_name text;
  v_unit text;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if coalesce(p_quantity, 0) <= 0 then
    raise exception 'Số lượng nhập không hợp lệ';
  end if;
  if not exists (select 1 from public.ingredients where ingredient_id = p_ingredient_id) then
    raise exception 'Không tìm thấy nguyên liệu';
  end if;
  select coalesce(nullif(item_name, ''), nullif(ingredient_name, ''), p_ingredient_id::text),
         coalesce(nullif(unit, ''), nullif(unit_of_measure, ''), 'đơn vị')
    into v_name, v_unit
  from public.ingredients
  where ingredient_id = p_ingredient_id;

  v_code := nullif(trim(coalesce(p_batch_code, '')), '');
  if v_code is null then
    v_code := 'LOT-' || to_char(now(), 'YYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 6);
  end if;

  insert into public.inventory_batches (
    name, batch_code, warehouse, ingredient_id, qty, unit, cost, expiry_date, unit_cost, received_at
  ) values (
    v_name, v_code, 'Hầm B1', p_ingredient_id, p_quantity, v_unit, coalesce(p_unit_cost, 0), p_expiry_date, coalesce(p_unit_cost, 0), coalesce(p_received_at, now())
  ) returning id into v_batch_id;

  update public.ingredients
  set stock_quantity = coalesce(stock_quantity, 0) + p_quantity
  where ingredient_id = p_ingredient_id;

  return v_batch_id;
end;
$$;

revoke execute on function public.fn_receive_ingredient_batch(uuid, text, numeric, date, numeric, timestamptz) from public;
grant execute on function public.fn_receive_ingredient_batch(uuid, text, numeric, date, numeric, timestamptz) to authenticated;

notify pgrst, 'reload schema';
