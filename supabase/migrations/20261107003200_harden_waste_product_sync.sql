create or replace function public.ensure_waste_product(
  selected_name text,
  selected_unit text default 'sp',
  selected_price numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_product_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;

  if nullif(btrim(coalesce(selected_name, '')), '') is null then
    raise exception 'Tên mặt hàng không được để trống';
  end if;

  select p.product_id
    into resolved_product_id
  from public.products p
  where lower(btrim(coalesce(p.name, p.product_name, ''))) = lower(btrim(selected_name))
  limit 1;

  if resolved_product_id is null then
    begin
      insert into public.products (name, product_name, unit, price, product_price)
      values (
        selected_name,
        selected_name,
        coalesce(nullif(selected_unit, ''), 'sp'),
        coalesce(selected_price, 0),
        coalesce(selected_price, 0)
      )
      returning product_id into resolved_product_id;
    exception when unique_violation then
      select p.product_id
        into resolved_product_id
      from public.products p
      where lower(btrim(coalesce(p.name, p.product_name, ''))) = lower(btrim(selected_name))
      limit 1;
    end;
  end if;

  return resolved_product_id;
end;
$$;

revoke execute on function public.ensure_waste_product(text, text, numeric) from public;
grant execute on function public.ensure_waste_product(text, text, numeric) to authenticated;
