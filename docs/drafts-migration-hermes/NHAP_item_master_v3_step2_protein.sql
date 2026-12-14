-- NHAP (chưa phải migration, chưa có timestamp). Master SKU v3 - Bước 2: nạp 15 mã đạm RM-PR-001..015-KG và nối với ingredients cũ.
-- Phụ thuộc NHAP_item_master_v3_step1. Idempotent. CHƯA apply lên production. Hoàn tác: NHAP_item_master_v3_step2_protein_rollback.sql
-- Mapping theo ingredient_code (text, ví dụ BT005), KHÔNG theo tên, KHÔNG đụng khóa chính ingredients. [CẦN DUYỆT] mã 002-014 là đề xuất.
-- Trạng thái DRAFT: chỉ chuyển ACTIVE sau khi anh Sinh duyệt danh sách. [CẦN DUYỆT] các mã 002-014 là đề xuất.

insert into public.item_master (sku_code, line, group_code, name, base_unit, status, legacy_codes) values
  ('RM-PR-001-KG','RM','PR','Thịt lợn ba chỉ',            'KG','DRAFT','["BT005","NL038","BT083"]'::jsonb),
  ('RM-PR-002-KG','RM','PR','Thịt lợn nạc vai',           'KG','DRAFT','["BT014","NL044","BT082"]'::jsonb),
  ('RM-PR-003-KG','RM','PR','Thịt lợn nạc thăn',          'KG','DRAFT','["BT013","BT165"]'::jsonb),
  ('RM-PR-004-KG','RM','PR','Thịt lợn xay',               'KG','DRAFT','["BT004","BT156","BT166"]'::jsonb),
  ('RM-PR-005-KG','RM','PR','Thịt lợn chân giò',          'KG','DRAFT','["BT012","NL039"]'::jsonb),
  ('RM-PR-006-KG','RM','PR','Sườn lợn',                   'KG','DRAFT','["BT059","BT098","NL034"]'::jsonb),
  ('RM-PR-007-KG','RM','PR','Xương ống lợn',              'KG','DRAFT','["BT001","BT099","BT169(00077)"]'::jsonb),
  ('RM-PR-008-KG','RM','PR','Gà nguyên con đông lạnh',    'KG','DRAFT','["BT027"]'::jsonb),
  ('RM-PR-009-KG','RM','PR','Đùi gà góc tư',              'KG','DRAFT','["BT140","BT029","NL053"]'::jsonb),
  ('RM-PR-010-KG','RM','PR','Ức gà phi lê',               'KG','DRAFT','["BT152","BT095","BT163"]'::jsonb),
  ('RM-PR-011-KG','RM','PR','Cánh gà',                    'KG','DRAFT','["BT042"]'::jsonb),
  ('RM-PR-012-KG','RM','PR','Thịt bò mông',               'KG','DRAFT','["BT023"]'::jsonb),
  ('RM-PR-013-KG','RM','PR','Cá ba sa fillet đông lạnh',  'KG','DRAFT','["BC008"]'::jsonb),
  ('RM-PR-014-KG','RM','PR','Tôm thẻ đông lạnh',          'KG','DRAFT','["BC092"]'::jsonb),
  ('RM-PR-015-KG','RM','PR','Giò lụa',                    'KG','DRAFT','["NL020","BT103"]'::jsonb)
on conflict (sku_code) do nothing;

-- Nối ingredients -> master theo legacy_codes. Chỉ gán khi chưa có master (chạy lại không ghi đè).
update public.ingredients i
   set master_sku_id = im.id
  from public.item_master im
 where im.sku_code like 'RM-PR-%'
   and im.legacy_codes ? i.ingredient_code
   and i.master_sku_id is null;

-- Kiểm tra sau nạp (chỉ báo, không chặn): mã legacy không tìm thấy trong ingredients.
do $$
declare v_missing text;
begin
  select string_agg(c.code, ', ') into v_missing
  from public.item_master im
  cross join lateral jsonb_array_elements_text(im.legacy_codes) as c(code)
  where im.sku_code like 'RM-PR-%'
    and not exists (select 1 from public.ingredients i where i.ingredient_code = c.code);
  if v_missing is not null then
    raise notice 'Mã legacy không có trong ingredients: %', v_missing;
  end if;
end $$;
