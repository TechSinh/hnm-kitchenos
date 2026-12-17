-- Q4 (docs/KE_HOACH_NHAP_DINH_MUC.md): fn_import_recipe_norms tạo thêm dòng `dishes` (dish_id = hnm_dishes.id) cho món nhóm "Bệnh lý",
-- để fn_update_therapeutic_order_status tìm được BOM nhập từ Excel. Chỉ thêm dòng thiếu; không sửa/xoá dòng dishes có sẵn. Idempotent.
-- Bản vá của 20261216160000 (create or replace). Hoàn tác: docs/rollback/20261217090000_import_norms_create_dishes_row.undo.sql
-- Bước 2 nhập định mức từ Excel (docs/KE_HOACH_NHAP_DINH_MUC.md, mục 5): một RPC nhận JSON đã đọc từ file V5, xem trước (mặc định) hoặc ghi.
-- Ghi: BOM NHÁP mới (không đè bản đã duyệt), giá NCC thành dòng mới, phiếu cân, ghép tên (hnm_ingredient_mappings), thực đơn theo thứ.
-- Một lỗi ở bất kỳ dòng nào thì không ghi gì và trả danh sách lỗi theo (mục, số dòng). Gọi lại cùng nội dung = không thêm gì (idempotent).

create or replace function public.fn_norm_recipe_unit(p_unit text)
returns text language sql immutable set search_path = public, pg_temp as $$
  select case lower(normalize(btrim(coalesce(p_unit, '')), NFC))
    when 'qủa' then 'quả' when 'cai' then 'cái' else lower(normalize(btrim(coalesce(p_unit, '')), NFC)) end
$$;
revoke all on function public.fn_norm_recipe_unit(text) from public, anon;
grant execute on function public.fn_norm_recipe_unit(text) to authenticated, service_role;

create or replace function public.fn_import_recipe_norms(p_payload jsonb, p_dry_run boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_dish record;
  v_dish_id uuid;
  v_latest uuid;
  v_bom_id uuid;
  v_errors jsonb;
  v_n_err int;
  c_dishes_new int := 0; c_disp_new int := 0; c_boms_new int := 0; c_boms_same int := 0;
  c_prices_new int := 0; c_prices_same int := 0;
  c_w_new int := 0; c_w_same int := 0;
  c_map_new int := 0; c_map_upd int := 0; c_wd int := 0;
begin
  if not public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','CHEF']) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Dữ liệu nhập phải là một object JSON' using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(p_payload->'recipes'), 0) + coalesce(jsonb_array_length(p_payload->'prices'), 0)
     + coalesce(jsonb_array_length(p_payload->'weighings'), 0) + coalesce(jsonb_array_length(p_payload->'mappings'), 0) = 0 then
    raise exception 'Không có dữ liệu để nhập' using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(p_payload->'recipes'), 0) > 2000 or coalesce(jsonb_array_length(p_payload->'prices'), 0) > 5000
     or coalesce(jsonb_array_length(p_payload->'weighings'), 0) > 5000 or coalesce(jsonb_array_length(p_payload->'mappings'), 0) > 2000 then
    raise exception 'Quá nhiều dòng trong một lần nhập' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('fn_import_recipe_norms'));

  drop table if exists pg_temp._r; drop table if exists pg_temp._p; drop table if exists pg_temp._w;
  drop table if exists pg_temp._m; drop table if exists pg_temp._e;
  create temp table _e (section text, source_row int, message text) on commit drop;

  begin
    create temp table _r on commit drop as
      select lower(normalize(regexp_replace(btrim(coalesce(d.dish_name, '')), '\s+', ' ', 'g'), NFC)) as k,
             regexp_replace(btrim(coalesce(d.dish_name, '')), '\s+', ' ', 'g') as dish_name,
             btrim(coalesce(d.category, '')) as category, d.weekdays, d.weekday_label,
             x.source_row, btrim(coalesce(x.ingredient_id, '')) as ingredient_id, x.quantity,
             public.fn_norm_recipe_unit(x.unit) as unit, upper(btrim(coalesce(x.weigh_state, ''))) as weigh_state
      from jsonb_to_recordset(coalesce(p_payload->'recipes', '[]'::jsonb))
             as d(dish_name text, category text, weekdays jsonb, weekday_label text, rows jsonb)
      cross join lateral jsonb_to_recordset(coalesce(d.rows, '[]'::jsonb))
             as x(source_row int, ingredient_id text, quantity numeric, unit text, weigh_state text);
    create temp table _p on commit drop as
      select x.source_row, btrim(coalesce(x.ingredient_id, '')) as ingredient_id, x.price, x.effective_date, x.valid_to,
             nullif(btrim(coalesce(x.supplier_id, '')), '') as supplier_id, x.pack_size, nullif(btrim(coalesce(x.pack_unit, '')), '') as pack_unit,
             nullif(btrim(coalesce(x.note, '')), '') as note
      from jsonb_to_recordset(coalesce(p_payload->'prices', '[]'::jsonb))
             as x(source_row int, ingredient_id text, price numeric, effective_date date, valid_to date, supplier_id text, pack_size numeric, pack_unit text, note text);
    create temp table _w on commit drop as
      select x.source_row, btrim(coalesce(x.ingredient_id, '')) as ingredient_id, x.weigh_date, x.before_g, x.after_trim_g, x.after_cook_g
      from jsonb_to_recordset(coalesce(p_payload->'weighings', '[]'::jsonb))
             as x(source_row int, ingredient_id text, weigh_date date, before_g numeric, after_trim_g numeric, after_cook_g numeric);
    create temp table _m on commit drop as
      select x.source_row, lower(normalize(regexp_replace(btrim(coalesce(x.temp_name, '')), '\s+', ' ', 'g'), NFC)) as temp_code,
             btrim(coalesce(x.temp_name, '')) as temp_name, btrim(coalesce(x.ingredient_id, '')) as ingredient_id, x.conversion_factor
      from jsonb_to_recordset(coalesce(p_payload->'mappings', '[]'::jsonb))
             as x(source_row int, temp_name text, ingredient_id text, conversion_factor numeric);
  exception when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format or datatype_mismatch then
    return jsonb_build_object('ok', false, 'dry_run', p_dry_run, 'error_count', 1,
      'errors', jsonb_build_array(jsonb_build_object('section', 'payload', 'row', null, 'message', 'Dữ liệu sai kiểu (số, ngày hoặc cấu trúc): ' || sqlerrm)));
  end;

  -- Công thức
  insert into _e select 'recipes', source_row, 'Thiếu tên món/mã-bữa' from _r where k = '';
  insert into _e select 'recipes', source_row, 'Nhóm hàng phải là "Bệnh lý" hoặc "Căn tin"' from _r where category not in ('Bệnh lý', 'Căn tin');
  insert into _e select 'recipes', r.source_row, 'Chưa có mã nguyên liệu "' || r.ingredient_id || '" (ghép tên trước khi lưu)'
    from _r r where not exists (select 1 from public.hnm_ingredients i where i.ingredient_id = r.ingredient_id);
  insert into _e select 'recipes', source_row, 'Số gam phải lớn hơn 0 và không quá 100000 (ô trống không được ghi 0)'
    from _r where quantity is null or quantity <= 0 or quantity > 100000;
  insert into _e select 'recipes', source_row, 'Phải khai số gam cân lúc nào: RAW, TRIMMED hoặc COOKED' from _r where weigh_state not in ('RAW', 'TRIMMED', 'COOKED');
  insert into _e select 'recipes', r.source_row, 'Đơn vị "' || r.unit || '" không khớp đơn vị kho "' || public.fn_norm_recipe_unit(i.unit) || '" (chỉ g với kg hoặc cùng đơn vị)'
    from _r r join public.hnm_ingredients i on i.ingredient_id = r.ingredient_id
    where r.unit = '' or not (r.unit = public.fn_norm_recipe_unit(i.unit) or (r.unit = 'g' and public.fn_norm_recipe_unit(i.unit) = 'kg'));
  insert into _e select 'recipes', min(source_row), 'Trùng món và nguyên liệu (' || min(dish_name) || ' / ' || ingredient_id || ')'
    from _r group by k, category, ingredient_id having count(*) > 1;
  insert into _e select 'recipes', min(source_row), 'Món có cùng tên nhưng khác nhóm hàng hoặc mẫu thứ: ' || min(dish_name)
    from _r group by k having count(distinct category) > 1 or count(distinct coalesce(weekdays::text, '')) > 1;
  insert into _e select 'recipes', min(source_row), 'Thứ phải là mảng số 1..7 (1 = Thứ 2, 7 = Chủ Nhật), không rỗng: ' || min(dish_name)
    from _r where weekdays is not null and weekdays <> 'null'::jsonb
      and (jsonb_typeof(weekdays) <> 'array' or jsonb_array_length(weekdays) not between 1 and 7
           or exists (select 1 from jsonb_array_elements_text(weekdays) e where e !~ '^[1-7]$'))
    group by k;

  -- Giá
  insert into _e select 'prices', p.source_row, 'Chưa có mã nguyên liệu "' || p.ingredient_id || '"'
    from _p p where not exists (select 1 from public.hnm_ingredients i where i.ingredient_id = p.ingredient_id);
  insert into _e select 'prices', source_row, 'Giá phải lớn hơn 0' from _p where price is null or price <= 0;
  insert into _e select 'prices', source_row, 'Thiếu ngày bắt đầu' from _p where effective_date is null;
  insert into _e select 'prices', source_row, 'Ngày hết hạn trước ngày bắt đầu' from _p where valid_to < effective_date;
  insert into _e select 'prices', source_row, 'Quy cách đóng gói phải lớn hơn 0' from _p where pack_size is not null and pack_size <= 0;
  insert into _e select 'prices', min(source_row), 'Trùng nguyên liệu + NCC + ngày bắt đầu trong file' from _p group by ingredient_id, coalesce(supplier_id, ''), effective_date having count(*) > 1;
  insert into _e select 'prices', p.source_row, 'Đã có giá khác cho cùng NCC và ngày bắt đầu; giá cũ không bị sửa, hãy dùng ngày bắt đầu mới'
    from _p p join public.hnm_ingredient_prices e
      on e.ingredient_id = p.ingredient_id and coalesce(e.supplier_id, '') = coalesce(p.supplier_id, '') and e.effective_date = p.effective_date
    where e.price is distinct from p.price;

  -- Phiếu cân
  insert into _e select 'weighings', w.source_row, 'Chưa có mã nguyên liệu "' || w.ingredient_id || '"'
    from _w w where not exists (select 1 from public.hnm_ingredients i where i.ingredient_id = w.ingredient_id);
  insert into _e select 'weighings', source_row, 'Thiếu ngày cân' from _w where weigh_date is null;
  insert into _e select 'weighings', source_row, 'Cân trước phải lớn hơn 0' from _w where before_g is null or before_g <= 0;
  insert into _e select 'weighings', source_row, 'Ô không cân phải để TRỐNG, không ghi 0 hoặc số âm'
    from _w where (after_trim_g is not null and after_trim_g <= 0) or (after_cook_g is not null and after_cook_g <= 0);
  insert into _e select 'weighings', source_row, 'Cân sau sơ chế lớn hơn cân trước' from _w where after_trim_g > before_g;
  insert into _e select 'weighings', source_row, 'Cân sau nấu lớn hơn cân trước đó' from _w where after_cook_g > coalesce(after_trim_g, before_g);
  insert into _e select 'weighings', min(source_row), 'Trùng dòng cân (cùng ngày, nguyên liệu, số cân)'
    from _w group by weigh_date, ingredient_id, before_g, after_trim_g, after_cook_g having count(*) > 1;

  -- Ghép tên
  insert into _e select 'mappings', source_row, 'Thiếu tên cần ghép' from _m where temp_code = '';
  insert into _e select 'mappings', m.source_row, 'Mã nguyên liệu "' || m.ingredient_id || '" không có hoặc chưa có id'
    from _m m where not exists (select 1 from public.hnm_ingredients i where i.ingredient_id = m.ingredient_id and i.id is not null);
  insert into _e select 'mappings', source_row, 'Hệ số quy đổi phải lớn hơn 0 (hoặc để trống)' from _m where conversion_factor is not null and conversion_factor <= 0;
  insert into _e select 'mappings', min(source_row), 'Một tên ghép hai lần trong file: ' || min(temp_name) from _m group by temp_code having count(*) > 1;

  select count(*) into v_n_err from _e;
  if v_n_err > 0 then
    select coalesce(jsonb_agg(jsonb_build_object('section', section, 'row', source_row, 'message', message) order by section, source_row), '[]'::jsonb)
      into v_errors from (select * from _e order by section, source_row limit 200) t;
    return jsonb_build_object('ok', false, 'dry_run', p_dry_run, 'error_count', v_n_err, 'errors', v_errors);
  end if;

  -- Đếm theo dữ liệu hiện có (dùng cho cả xem trước lẫn ghi)
  select count(*) into c_prices_same from _p p join public.hnm_ingredient_prices e
    on e.ingredient_id = p.ingredient_id and coalesce(e.supplier_id, '') = coalesce(p.supplier_id, '') and e.effective_date = p.effective_date;
  c_prices_new := (select count(*) from _p) - c_prices_same;
  select count(*) into c_w_same from _w w where exists (select 1 from public.hnm_yield_weighings y where y.import_key = md5(concat_ws('|', w.weigh_date, w.ingredient_id, w.before_g, w.after_trim_g, w.after_cook_g)));
  c_w_new := (select count(*) from _w) - c_w_same;
  select count(*) filter (where e.id is null), count(*) filter (where e.id is not null) into c_map_new, c_map_upd
    from _m m left join public.hnm_ingredient_mappings e on e.temp_code = m.temp_code;

  for v_dish in select distinct on (k) k, dish_name, category, weekdays, weekday_label from _r order by k loop
    select d.id into v_dish_id from public.hnm_dishes d
      where d.category = v_dish.category
        and lower(normalize(regexp_replace(btrim(d.dish_name), '\s+', ' ', 'g'), NFC)) = v_dish.k
      order by d.created_at limit 1;
    if v_dish_id is null then
      c_dishes_new := c_dishes_new + 1;
      if not p_dry_run then
        insert into public.hnm_dishes (dish_name, category, status) values (v_dish.dish_name, v_dish.category, 'ACTIVE') returning id into v_dish_id;
      end if;
    end if;

    -- Q4: xuất kho bệnh lý đọc dishes.dish_id = hnm_dishes.id, nên món Bệnh lý cần thêm dòng dishes (chỉ thêm, không sửa dòng cũ).
    if v_dish.category = 'Bệnh lý' and (v_dish_id is null or not exists (select 1 from public.dishes x where x.dish_id = v_dish_id)) then
      c_disp_new := c_disp_new + 1;
      if not p_dry_run then
        insert into public.dishes (dish_id, dish_name, category, status) values (v_dish_id, v_dish.dish_name, 'Bệnh lý', 'ACTIVE');
      end if;
    end if;

    v_latest := null;
    if v_dish_id is not null then
      select v.id into v_latest from public.hnm_bom_versions v
        where v.dish_id = v_dish_id::text and v.status in ('DRAFT', 'APPROVED') order by v.version desc limit 1;
    end if;

    if v_latest is not null and not exists (
      (select ingredient_id::text, quantity_per_serving, lower(btrim(unit::text)), weigh_state from public.hnm_dish_bom where bom_version_id = v_latest
       except select ingredient_id, quantity, unit, weigh_state from _r where k = v_dish.k)
      union all
      (select ingredient_id, quantity, unit, weigh_state from _r where k = v_dish.k
       except select ingredient_id::text, quantity_per_serving, lower(btrim(unit::text)), weigh_state from public.hnm_dish_bom where bom_version_id = v_latest)
    ) then
      c_boms_same := c_boms_same + 1;
    else
      c_boms_new := c_boms_new + 1;
      if not p_dry_run then
        insert into public.hnm_bom_versions (dish_id, version, status, created_by)
          values (v_dish_id::text, (select coalesce(max(version), 0) + 1 from public.hnm_bom_versions where dish_id = v_dish_id::text), 'DRAFT', auth.uid())
          returning id into v_bom_id;
        insert into public.hnm_dish_bom (bom_version_id, ingredient_id, quantity_per_serving, unit, weigh_state, source_row)
          select v_bom_id, ingredient_id, quantity, unit, weigh_state, source_row from _r where k = v_dish.k;
      end if;
    end if;

    if v_dish.weekdays is not null and v_dish.weekdays <> 'null'::jsonb then
      c_wd := c_wd + 1;
      if not p_dry_run then
        insert into public.hnm_menu_weekday_pattern (dish_id, weekdays, label)
          values (v_dish_id, array(select distinct e::smallint from jsonb_array_elements_text(v_dish.weekdays) e order by 1), v_dish.weekday_label)
          on conflict (dish_id) do update set weekdays = excluded.weekdays, label = excluded.label;
      end if;
    end if;
    v_dish_id := null;
  end loop;

  if not p_dry_run then
    insert into public.hnm_ingredient_prices (ingredient_id, price, effective_date, valid_to, supplier_id, pack_size, pack_unit, note, created_by)
      select ingredient_id, price, effective_date, valid_to, supplier_id, pack_size, pack_unit, note, coalesce(auth.uid()::text, 'import')
      from _p on conflict (ingredient_id, (coalesce(supplier_id, '')), effective_date) do nothing;
    insert into public.hnm_yield_weighings (weigh_date, ingredient_id, weight_before_g, weight_after_trim_g, weight_after_cook_g, import_key, created_by)
      select weigh_date, ingredient_id, before_g, after_trim_g, after_cook_g, md5(concat_ws('|', weigh_date, ingredient_id, before_g, after_trim_g, after_cook_g)), auth.uid()
      from _w on conflict (import_key) do nothing;
    insert into public.hnm_ingredient_mappings (temp_code, temp_name, canonical_ingredient_id, canonical_ingredient_code, conversion_factor, updated_at)
      select m.temp_code, m.temp_name, i.id, i.ingredient_id, m.conversion_factor, now()
      from _m m join public.hnm_ingredients i on i.ingredient_id = m.ingredient_id
      on conflict (temp_code) do update set temp_name = excluded.temp_name, canonical_ingredient_id = excluded.canonical_ingredient_id,
        canonical_ingredient_code = excluded.canonical_ingredient_code, conversion_factor = excluded.conversion_factor, updated_at = now();
  end if;

  return jsonb_build_object('ok', true, 'dry_run', p_dry_run, 'error_count', 0, 'summary', jsonb_build_object(
    'dishes_new', c_dishes_new, 'dishes_rows_new', c_disp_new, 'boms_new', c_boms_new, 'boms_unchanged', c_boms_same,
    'weekday_patterns', c_wd, 'prices_new', c_prices_new, 'prices_existing', c_prices_same,
    'weighings_new', c_w_new, 'weighings_existing', c_w_same, 'mappings_new', c_map_new, 'mappings_updated', c_map_upd));
end;
$$;

revoke all on function public.fn_import_recipe_norms(jsonb, boolean) from public, anon;
grant execute on function public.fn_import_recipe_norms(jsonb, boolean) to authenticated, service_role;
