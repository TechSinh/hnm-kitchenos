-- Nhập định lượng món Bệnh lý từ Excel: tạo món chưa có + bản BOM NHÁP (duyệt ở /dishes-bom bằng fn_approve_dish_bom).
-- Idempotent: khoá advisory chặn gọi đồng thời; món có BOM nháp/đã duyệt mới nhất giống hệt thì bỏ qua.
-- Toàn bộ trong một giao dịch: một dòng sai thì không ghi gì. Mã nguyên liệu phải có sẵn trong hnm_ingredients.
create or replace function public.fn_import_weekly_bom(p_items jsonb)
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
  v_missing text;
  v_dishes int := 0;
  v_boms int := 0;
  v_same int := 0;
begin
  if not public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','CHEF']) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 500 then
    raise exception 'Dữ liệu nhập phải có từ 1 đến 500 dòng' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('fn_import_weekly_bom'));

  drop table if exists pg_temp._imp_bom;
  create temp table _imp_bom on commit drop as
    select lower(normalize(regexp_replace(btrim(t.dish_name), '\s+', ' ', 'g'), NFC)) as k,
           regexp_replace(btrim(t.dish_name), '\s+', ' ', 'g') as dish_name,
           btrim(t.ingredient_id) as ingredient_id,
           t.quantity_per_serving, btrim(t.unit) as unit
    from jsonb_to_recordset(p_items)
      as t(dish_name text, ingredient_id text, quantity_per_serving numeric, unit text);

  if exists (select 1 from pg_temp._imp_bom where coalesce(k, '') = '' or coalesce(ingredient_id, '') = ''
             or coalesce(unit, '') = '' or quantity_per_serving is null
             or quantity_per_serving <= 0 or quantity_per_serving > 100000) then
    raise exception 'Có dòng thiếu tên món, mã, đơn vị hoặc định lượng không hợp lệ' using errcode = '22023';
  end if;
  if exists (select 1 from pg_temp._imp_bom group by k, ingredient_id having count(*) > 1) then
    raise exception 'Có dòng trùng món và nguyên liệu' using errcode = '22023';
  end if;
  select string_agg(distinct b.ingredient_id, ', ') into v_missing
    from pg_temp._imp_bom b
    where not exists (select 1 from public.hnm_ingredients i where i.ingredient_id = b.ingredient_id);
  if v_missing is not null then
    raise exception 'Thiếu mã nguyên liệu: %', v_missing using errcode = '23503';
  end if;

  for v_dish in select distinct on (k) k, dish_name from pg_temp._imp_bom order by k loop
    select d.id into v_dish_id from public.hnm_dishes d
      where d.category = 'Bệnh lý'
        and lower(normalize(regexp_replace(btrim(d.dish_name), '\s+', ' ', 'g'), NFC)) = v_dish.k
      order by d.created_at limit 1;
    if v_dish_id is null then
      insert into public.hnm_dishes (dish_name, category, status)
        values (v_dish.dish_name, 'Bệnh lý', 'ACTIVE') returning id into v_dish_id;
      v_dishes := v_dishes + 1;
    end if;

    select v.id into v_latest from public.hnm_bom_versions v
      where v.dish_id = v_dish_id::text and v.status in ('DRAFT', 'APPROVED')
      order by v.version desc limit 1;

    if v_latest is not null and not exists (
      (select ingredient_id::text, quantity_per_serving, unit::text from public.hnm_dish_bom where bom_version_id = v_latest
       except select ingredient_id, quantity_per_serving, unit from pg_temp._imp_bom where k = v_dish.k)
      union all
      (select ingredient_id, quantity_per_serving, unit from pg_temp._imp_bom where k = v_dish.k
       except select ingredient_id::text, quantity_per_serving, unit::text from public.hnm_dish_bom where bom_version_id = v_latest)
    ) then
      v_same := v_same + 1;
    else
      insert into public.hnm_bom_versions (dish_id, version, status, created_by)
        values (v_dish_id::text,
                (select coalesce(max(version), 0) + 1 from public.hnm_bom_versions where dish_id = v_dish_id::text),
                'DRAFT', auth.uid())
        returning id into v_bom_id;
      insert into public.hnm_dish_bom (bom_version_id, ingredient_id, quantity_per_serving, unit)
        select v_bom_id, ingredient_id, quantity_per_serving, unit from pg_temp._imp_bom where k = v_dish.k;
      v_boms := v_boms + 1;
    end if;
  end loop;

  return jsonb_build_object('dishes_created', v_dishes, 'boms_created', v_boms, 'unchanged', v_same);
end;
$$;

revoke all on function public.fn_import_weekly_bom(jsonb) from public, anon;
grant execute on function public.fn_import_weekly_bom(jsonb) to authenticated, service_role;
