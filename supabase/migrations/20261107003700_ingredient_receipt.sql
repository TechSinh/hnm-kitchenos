create or replace function public.fn_receive_ingredient_batch(
  p_ingredient_id text,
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

  v_code := nullif(trim(coalesce(p_batch_code, '')), '');
  if v_code is null then
    v_code := 'LOT-' || to_char(now(), 'YYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 6);
  end if;

  insert into public.inventory_batches (
    batch_code, ingredient_id, qty, expiry_date, unit_cost, received_at
  ) values (
    v_code, p_ingredient_id, p_quantity, p_expiry_date, coalesce(p_unit_cost, 0), coalesce(p_received_at, now())
  ) returning id into v_batch_id;

  update public.ingredients
  set stock_quantity = coalesce(stock_quantity, 0) + p_quantity,
      updated_at = now()
  where ingredient_id = p_ingredient_id;

  return v_batch_id;
end;
$$;

revoke execute on function public.fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamptz) from public;
grant execute on function public.fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamptz) to authenticated;

notify pgrst, 'reload schema';
