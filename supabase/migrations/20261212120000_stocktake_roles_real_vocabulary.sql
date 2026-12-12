-- T-0010: chốt role kiểm kê theo role thật trong user_roles (người dùng duyệt 2026-12-12).
-- 20261210100000_standardize_stocktake_approval dùng role WAREHOUSE/TQL_DU_AN không tồn tại trong user_roles.
-- Gửi duyệt: KHO, ADMIN, MANAGER. Duyệt (điều chỉnh tồn kho thật): ADMIN, MANAGER, FINANCE, KETOAN.
-- Chỉ create or replace hai hàm (cùng chữ ký, grant giữ nguyên: authenticated, không anon).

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
     or not public.has_any_role(array['KHO', 'ADMIN', 'MANAGER']) then
    raise exception 'Chỉ KHO, ADMIN hoặc MANAGER mới được gửi duyệt phiếu kiểm kê';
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
--    Chỉ ADMIN, MANAGER, FINANCE, KETOAN. Điều chỉnh đúng bảng hnm_inventory_batches + hnm_ingredients.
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
  if not public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN']) then
    raise exception 'Chỉ ADMIN, MANAGER, FINANCE hoặc KETOAN được phê duyệt phiếu kiểm kê (quyền hiện tại: %)', v_role;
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


revoke all on function public.fn_submit_stocktake(uuid) from public, anon;
revoke all on function public.fn_approve_stocktake(uuid) from public, anon;
grant execute on function public.fn_submit_stocktake(uuid) to authenticated;
grant execute on function public.fn_approve_stocktake(uuid) to authenticated;
