-- Chuẩn hóa luồng duyệt phiếu kiểm kê.
-- Bối cảnh đã xác minh trên DB kbdiptqwriexfdmepofr:
--   * hnm_stocktake_sessions.status đã mở đủ DRAFT / SUBMITTED / APPROVED.
--   * fn_create_stocktake_draft đã đọc hnm_inventory_batches + hnm_ingredients (không cần sửa).
--   * fn_approve_stocktake(p_session_id uuid) đã cập nhật hnm_inventory_batches.qty và
--     hnm_ingredients.stock_quantity, nhưng thiếu kiểm tra vai trò duyệt.
--   * fn_approve_stocktake_session(uuid, uuid, text) là bản cũ còn trỏ public.inventory_batches
--     (bảng rỗng) và dùng trạng thái PENDING_APPROVAL không tồn tại -> phải bỏ.
-- Nguyên tắc: KHÔNG mở quyền anon, KHÔNG đổi blocksPatientMealDelivery.

-- 1. Gửi duyệt: DRAFT -> SUBMITTED. Chỉ ADMIN/WAREHOUSE, phải có ít nhất 1 số đếm.
create or replace function public.fn_submit_stocktake(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_total integer;
  v_missing integer;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO mới được gửi duyệt phiếu kiểm kê';
  end if;

  select status into v_status
  from public.hnm_stocktake_sessions
  where id = p_session_id
  for update;

  if v_status is null then
    raise exception 'Phiếu kiểm kê không tồn tại';
  end if;
  if v_status <> 'DRAFT' then
    raise exception 'Chỉ phiếu nháp mới được gửi duyệt';
  end if;

  select count(*), count(*) filter (where actual_qty is null)
    into v_total, v_missing
  from public.hnm_stocktake_lines
  where session_id = p_session_id;

  if v_total = 0 then
    raise exception 'Phiếu kiểm kê chưa có dòng lô nào';
  end if;
  if v_missing = v_total then
    raise exception 'Phải nhập ít nhất một số đếm thực tế trước khi gửi duyệt';
  end if;
  if v_missing > 0 then
    raise exception 'Còn % dòng chưa nhập số đếm thực tế', v_missing;
  end if;

  update public.hnm_stocktake_sessions
    set status = 'SUBMITTED', submitted_by = auth.uid(), submitted_at = clock_timestamp()
  where id = p_session_id;
end;
$$;

-- 2. Duyệt phiếu: SUBMITTED -> APPROVED, điều chỉnh tồn kho thật.
--    Chỉ ADMIN hoặc TQL_DU_AN. Điều chỉnh đúng bảng hnm_inventory_batches + hnm_ingredients.
create or replace function public.fn_approve_stocktake(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_status text;
  v_line record;
  v_variance numeric;
  v_lines integer := 0;
begin
  if v_actor is null then
    raise exception 'Chưa đăng nhập';
  end if;

  v_role := coalesce(public.get_user_role(v_actor), '');
  if v_role not in ('ADMIN', 'TQL_DU_AN') then
    raise exception 'Chỉ ADMIN hoặc TQL_DU_AN được phê duyệt phiếu kiểm kê (quyền hiện tại: %)', v_role;
  end if;

  select status into v_status
  from public.hnm_stocktake_sessions
  where id = p_session_id
  for update;

  if v_status is null then
    raise exception 'Phiếu kiểm kê không tồn tại';
  end if;
  if v_status <> 'SUBMITTED' then
    raise exception 'Chỉ phiếu đã gửi duyệt mới được phê duyệt';
  end if;

  for v_line in
    select batch_id, ingredient_id, system_qty, actual_qty
    from public.hnm_stocktake_lines
    where session_id = p_session_id and actual_qty is not null
  loop
    v_variance := coalesce(v_line.actual_qty, 0) - coalesce(v_line.system_qty, 0);

    -- Cập nhật tồn lô thật
    update public.hnm_inventory_batches
      set qty = v_line.actual_qty
    where id = v_line.batch_id;

    -- Cập nhật tồn tổng của nguyên liệu theo đúng chênh lệch.
    -- Dùng alias ing cho bảng đích và lấy thẳng v_line.ingredient_id (không qua alias b
    -- của hnm_inventory_batches) để khử mọi nhập nhằng tên cột trong plpgsql.
    if v_variance <> 0 then
      update public.hnm_ingredients as ing
        set stock_quantity = coalesce(ing.stock_quantity, 0) + v_variance,
            updated_at = now()
      where ing.ingredient_id = v_line.ingredient_id;
    end if;

    v_lines := v_lines + 1;
  end loop;

  if v_lines = 0 then
    raise exception 'Phiếu không có dòng nào đã nhập số đếm để duyệt';
  end if;

  update public.hnm_stocktake_sessions
    set status = 'APPROVED',
        approved_by = v_actor,
        approved_at = clock_timestamp()
  where id = p_session_id;
end;
$$;

-- 3. Bỏ hàm duyệt cũ (trỏ bảng rỗng inventory_batches, trạng thái PENDING_APPROVAL).
drop function if exists public.fn_approve_stocktake_session(uuid, uuid, text);

-- 4. Siết quyền: cấm PUBLIC/anon, chỉ authenticated được gọi.
revoke all on function public.fn_submit_stocktake(uuid) from public, anon;
revoke all on function public.fn_approve_stocktake(uuid) from public, anon;

grant execute on function public.fn_submit_stocktake(uuid) to authenticated;
grant execute on function public.fn_approve_stocktake(uuid) to authenticated;

-- 5. Siết quyền 2 RPC kiểm kê cũ nếu chúng còn tồn tại.
--    Dùng to_regprocedure để migration không nổ khi môi trường thiếu hàm
--    (baseline giả lập, hoặc hàm đã bị bỏ ở môi trường khác).
--    Thiếu hàm thì bỏ qua: không tạo hàm mới, không mở quyền cho ai.
do $$
declare
  v_fn text;
begin
  foreach v_fn in array array[
    'public.fn_create_stocktake_draft(text, date, text, text)',
    'public.fn_save_stocktake_counts(uuid, jsonb)'
  ] loop
    if to_regprocedure(v_fn) is not null then
      execute format('revoke all on function %s from public, anon', v_fn);
      execute format('grant execute on function %s to authenticated', v_fn);
    else
      raise notice 'Bỏ qua %: hàm không tồn tại ở môi trường này', v_fn;
    end if;
  end loop;
end;
$$;
