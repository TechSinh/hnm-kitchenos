-- Chỉ chạy bằng kết nối quản trị tin cậy sau khi đối chiếu schema và sao lưu.
-- Dữ liệu nguyên liệu dưới đây là MẪU, không phải danh mục vận hành đã phê duyệt.
begin;
do $$
declare
  missing_accounts text;
  actual_fk text;
  wrong_items text;
begin
  select format('%I.%I(%I)', n.nspname, c.relname, a.attname) into actual_fk
  from pg_constraint k
  join pg_class c on c.oid = k.confrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute a on a.attrelid = k.confrelid and a.attnum = k.confkey[1]
  join pg_attribute child on child.attrelid = k.conrelid and child.attnum = k.conkey[1]
  where k.conrelid = 'public.user_roles'::regclass
    and k.conname = 'user_roles_id_fkey' and k.contype = 'f'
    and child.attname = 'id'
    and cardinality(k.conkey) = 1 and cardinality(k.confkey) = 1;
  if actual_fk is distinct from 'auth.users(id)' then
    raise exception 'FK user_roles_id_fkey không khớp auth.users(id): %', coalesce(actual_fk, 'không tìm thấy');
  end if;
  if not exists (
    select 1 from information_schema.columns where table_schema='public' and table_name='ingredients'
      and column_name='ingredient_id' and udt_name='uuid'
  ) then
    raise exception 'Mã ingredients.ingredient_id không phải UUID; cần đối chiếu schema BOM và nhập kho v2';
  end if;
  if not exists (
    select 1 from information_schema.columns where table_schema='public' and table_name='inventory_batches'
      and column_name='ingredient_id' and udt_name='uuid'
  ) or exists (
    select 1 from information_schema.columns where table_schema='public' and table_name='confidential_supplier_contracts'
      and column_name='ingredient_id' and udt_name <> 'uuid'
  ) then raise exception 'Mã nguyên liệu tại lô hoặc hợp đồng chưa là UUID'; end if;
  if to_regclass('public.warehouse_catalog') is null then
    raise exception 'Thiếu migration danh mục kho; không thể xác nhận tên kho FEFO';
  end if;
  if exists (
    select 1 from (values ('HAM_B1','Hầm B1'), ('KHO_SOP','Kho SOP'), ('KHO_CHIA','Kho chia suất')) expected(code, warehouse_name)
    left join public.warehouse_catalog actual on actual.code=expected.code and actual.warehouse_name=expected.warehouse_name
    where actual.code is null
  ) then raise exception 'Danh mục kho không khớp tên kho FEFO'; end if;
  select string_agg(expected.email, ', ') into missing_accounts
  from (values
    ('68dc02b8-a96a-4cf0-8dac-818cb88a3412'::uuid, 'admin@hnm.vn'),
    ('ebbdd5a4-2b1e-4319-b7ea-422640758542'::uuid, 'giamdoc@hnm.vn'),
    ('62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe'::uuid, 'ketoan@hnm.vn'),
    ('636fe75e-bd87-4446-85e0-bef2c08d36db'::uuid, 'viewer@hnm.vn'),
    ('69d6ba38-93dd-4a9a-a7ff-1ce4527f2429'::uuid, 'xsm@hnm.vn')
  ) expected(id,email)
  where not exists (
    select 1 from auth.users u where u.id=expected.id and lower(u.email)=expected.email
      and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= clock_timestamp())
  );
  if missing_accounts is not null then
    raise exception 'Tài khoản Auth không khớp, chưa xác minh hoặc bị khóa: %', missing_accounts;
  end if;
  insert into public.user_roles(id,role) values
    ('68dc02b8-a96a-4cf0-8dac-818cb88a3412','ADMIN'),
    ('ebbdd5a4-2b1e-4319-b7ea-422640758542','ADMIN'),
    ('69d6ba38-93dd-4a9a-a7ff-1ce4527f2429','WAREHOUSE'),
    ('62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe','FINANCE'),
    ('636fe75e-bd87-4446-85e0-bef2c08d36db','VIEWER')
  on conflict (id) do update set role=excluded.role, updated_at=clock_timestamp()
    where public.user_roles.role is distinct from excluded.role;
  insert into public.hnm_supplier_price_positions(user_id,position_code)
    values ('62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe','KE_TOAN_DU_AN')
  on conflict (user_id) do update set position_code=excluded.position_code, assigned_at=clock_timestamp()
    where public.hnm_supplier_price_positions.position_code is distinct from excluded.position_code;

  select string_agg(i.ingredient_id::text, ', ') into wrong_items
  from public.ingredients i
  join (values
    ('a1100000-0000-4000-8000-000000000001'::uuid,'Thịt mẫu','kg'),
    ('a1100000-0000-4000-8000-000000000002'::uuid,'Cá mẫu','kg'),
    ('a1100000-0000-4000-8000-000000000003'::uuid,'Rau củ mẫu','kg'),
    ('a1100000-0000-4000-8000-000000000004'::uuid,'Gia vị mẫu','g'),
    ('a1100000-0000-4000-8000-000000000005'::uuid,'Nước mẫu','ml'),
    ('a1100000-0000-4000-8000-000000000006'::uuid,'Nguyên liệu đóng thùng mẫu','thùng'),
    ('a1100000-0000-4000-8000-000000000007'::uuid,'Nguyên liệu đóng hộp mẫu','hộp')
  ) expected(id,name,unit) on i.ingredient_id::text=expected.id::text
  where i.item_name is distinct from expected.name or i.unit is distinct from expected.unit;
  if wrong_items is not null then raise exception 'UUID nguyên liệu mẫu đã dùng cho dữ liệu khác: %', wrong_items; end if;
  insert into public.ingredients(ingredient_id,item_name,unit,stock_quantity) values
    ('a1100000-0000-4000-8000-000000000001','Thịt mẫu','kg',0),
    ('a1100000-0000-4000-8000-000000000002','Cá mẫu','kg',0),
    ('a1100000-0000-4000-8000-000000000003','Rau củ mẫu','kg',0),
    ('a1100000-0000-4000-8000-000000000004','Gia vị mẫu','g',0),
    ('a1100000-0000-4000-8000-000000000005','Nước mẫu','ml',0),
    ('a1100000-0000-4000-8000-000000000006','Nguyên liệu đóng thùng mẫu','thùng',0),
    ('a1100000-0000-4000-8000-000000000007','Nguyên liệu đóng hộp mẫu','hộp',0)
  on conflict (ingredient_id) do nothing;
  raise notice 'Mã kho được ánh xạ sang tên kho trong inventory_batches.warehouse; luồng nhận hàng hiện chỉ nhập Hầm B1.';
  raise notice 'BOM lâm sàng hiện chỉ hỗ trợ kg/g; ml, thùng, hộp không được xuất qua luồng này.';
  raise notice 'Kế toán được gán FINANCE và chức danh đơn giá KE_TOAN_DU_AN.';
end $$;
commit;
