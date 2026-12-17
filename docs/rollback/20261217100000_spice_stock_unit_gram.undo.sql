-- Hoàn tác 20261217100000_spice_stock_unit_gram.sql: gia vị tính g trở lại Kg.
-- Mất thông tin: đơn vị cũ có dòng 'kg' thường, hoàn tác đặt hết 'Kg'; giá chuẩn đã làm tròn 0,01 đ/g nên nhân lại 1000 có thể lệch tới 5 đ/Kg.
-- Từ chối nếu đã có lô tồn của gia vị tính g (lô phải quy đổi riêng).
do $$
declare
  v_blocked int;
begin
  select count(*) into v_blocked
  from public.hnm_inventory_batches b
  join public.hnm_ingredients g on g.ingredient_id = b.ingredient_id
  where normalize(g.category_large, NFC) = normalize('Gia vị & Phụ gia', NFC)
    and lower(btrim(g.unit)) = 'g'
    and (coalesce(b.qty, 0) <> 0 or coalesce(b.quantity, 0) <> 0);
  if v_blocked > 0 then
    raise exception 'Còn % lô tồn của gia vị tính g; cần quy đổi lô sang Kg trước khi hoàn tác', v_blocked;
  end if;

  update public.hnm_ingredients
     set unit = 'Kg',
         stock_quantity = stock_quantity / 1000,
         initial_stock = initial_stock / 1000,
         min_stock_level = min_stock_level / 1000,
         max_stock_level = max_stock_level / 1000,
         reserved_qty = reserved_qty / 1000,
         standard_price = standard_price * 1000
   where normalize(category_large, NFC) = normalize('Gia vị & Phụ gia', NFC)
     and lower(btrim(unit)) = 'g';
end $$;
