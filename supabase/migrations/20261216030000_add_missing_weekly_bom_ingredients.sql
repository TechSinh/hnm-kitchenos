-- Thêm 6 mã nguyên liệu có trong sheet Dinh_Luong ("Thực đơn tuần và gọi đồ ( cập nhật ).xlsx") nhưng chưa có ở hnm_ingredients.
-- Tên và đơn vị lấy từ sheet Danh_Muc_Gia. Nhóm hàng, kho, giá để trống/mặc định: chưa có quyết định nghiệp vụ.
-- Idempotent: mã đã có thì bỏ qua, không đè dữ liệu.
insert into public.hnm_ingredients (ingredient_id, item_name, unit, storage_type) values
  ('BC059',     'Cá rô phi sống (phi lê)', 'Kg', null),
  ('BR043_LMM', 'Lá móc mật',              'Kg', null),
  ('BR_DUACHUA','Dưa chua',                'Kg', null),
  ('BR_DUDU',   'Đu đủ xanh',              'Kg', null),
  ('BR_LANOM',  'Lá nồm',                  'Kg', null),
  ('BT171',     'Móng giò heo kinh tế',    'Kg', null)
on conflict (ingredient_id) do nothing;
