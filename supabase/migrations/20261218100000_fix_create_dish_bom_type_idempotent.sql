-- T-0212 (anh Sinh duyệt 2026-12-25). Chưa áp production. Hoàn tác: docs/rollback/20261218100000_fix_create_dish_bom_type_idempotent.undo.sql
-- Lỗi: fn_create_dish_bom(uuid, jsonb, text) so `hnm_bom_versions.dish_id` (varchar) với `p_dish_id` (uuid)
-- -> "operator does not exist: character varying = uuid", nên BOM nhập tay chưa từng tạo được
-- (production: hnm_bom_versions và hnm_dish_bom đều 0 dòng). Giao diện gửi p_dish_id = hnm_dishes.id.
-- Sửa: ép p_dish_id::text khi so sánh và ghi; dùng khoá idempotency sẵn có (_hnm_idem_claim/_store) vì hàm cũ
-- bỏ qua p_idempotency_key (gửi lại cùng khoá tạo thêm một BOM nháp); khoá tư vấn theo món để hai người
-- tạo đồng thời không sinh trùng số phiên bản (bảng không có ràng buộc duy nhất dish_id+version).
-- Giữ nguyên chữ ký, kiểu trả về, vai được gọi, security definer, search_path. create or replace giữ quyền hiện có.
create or replace function public.fn_create_dish_bom(
  p_dish_id uuid,
  p_items jsonb,
  p_idempotency_key text default null
) returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_bom_id  uuid;
  v_scope   text := coalesce(auth.uid()::text, '');
  v_hash    text;
  v_cached  jsonb;
  v_item    jsonb;
begin
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,BEP,CHEF,QA,FINANCE,KETOAN,ACCOUNTANT}'::text[]) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  if p_dish_id is null or p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cần chọn món và ít nhất một nguyên liệu' using errcode = '22023';
  end if;

  if p_idempotency_key is not null then
    v_hash := md5(p_dish_id::text || '|' || p_items::text);
    v_cached := public._hnm_idem_claim('fn_create_dish_bom', v_scope, p_idempotency_key, v_hash);
    if v_cached is not null then
      return v_cached #>> '{}';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtext('fn_create_dish_bom:' || p_dish_id::text));

  insert into public.hnm_bom_versions (dish_id, version, status, created_by)
  values (
    p_dish_id::text,
    (select coalesce(max(version), 0) + 1 from public.hnm_bom_versions where dish_id = p_dish_id::text),
    'DRAFT', auth.uid()
  )
  returning id into v_bom_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    insert into public.hnm_dish_bom (bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent)
    values (
      v_bom_id,
      v_item->>'ingredient_id',
      (v_item->>'quantity_per_serving')::numeric,
      v_item->>'unit',
      (v_item->>'waste_percent')::numeric
    );
  end loop;

  if p_idempotency_key is not null then
    perform public._hnm_idem_store('fn_create_dish_bom', v_scope, p_idempotency_key, to_jsonb(v_bom_id::text));
  end if;
  return v_bom_id::text;
end;
$$;
