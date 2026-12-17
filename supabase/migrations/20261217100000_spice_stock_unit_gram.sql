-- T-0187: gia vị tính tồn kho bằng gam (anh Sinh 2026-12-17: "Gia vị đổi sang gam").
-- Lỗi gốc: tồn kho tính Kg với 2 chữ số thập phân nên gia vị dưới 0,4 g/suất bị làm tròn về 0
-- và mẻ bệnh lý báo "Định lượng nguyên liệu ... phải lớn hơn 0".
-- Chỉ đổi nguyên liệu nhóm "Gia vị & Phụ gia" đang tính Kg/kg (chai, lít, gói giữ nguyên: không có tỷ trọng để quy đổi).
-- Chạy lặp được: chỉ chọn dòng còn tính Kg, đã đổi sang g thì không nhân thêm lần nữa.
-- Từ chối (không đổi gì) nếu có lô tồn của các nguyên liệu này: lô phải quy đổi riêng, không đoán.
-- Giá chuẩn (standard_price, 2 chữ số thập phân) từ đ/Kg thành đ/g: làm tròn tới 0,01 đ/g (sai lệch tối đa 5 đ/Kg).
do $$
declare
  v_blocked int;
begin
  select count(*) into v_blocked
  from public.hnm_inventory_batches b
  join public.hnm_ingredients g on g.ingredient_id = b.ingredient_id
  where normalize(g.category_large, NFC) = normalize('Gia vị & Phụ gia', NFC)
    and lower(btrim(g.unit)) = 'kg'
    and (coalesce(b.qty, 0) <> 0 or coalesce(b.quantity, 0) <> 0);
  if v_blocked > 0 then
    raise exception 'Còn % lô tồn của gia vị tính Kg; cần quy đổi lô sang gam trước khi đổi đơn vị', v_blocked;
  end if;

  update public.hnm_ingredients
     set unit = 'g',
         stock_quantity = stock_quantity * 1000,
         initial_stock = initial_stock * 1000,
         min_stock_level = min_stock_level * 1000,
         max_stock_level = max_stock_level * 1000,
         reserved_qty = reserved_qty * 1000,
         standard_price = round(standard_price / 1000, 2)
   where normalize(category_large, NFC) = normalize('Gia vị & Phụ gia', NFC)
     and lower(btrim(unit)) = 'kg';
end $$;
