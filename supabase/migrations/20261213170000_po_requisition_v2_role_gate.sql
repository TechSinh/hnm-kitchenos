-- Cổng vai trò cho fn_create_po_from_requisition_v2: trước đây chỉ kiểm auth.uid(), nên CASHIER/VIEWER/
-- COURIER/QA cũng tạo được PO nháp. Nay chỉ vai trò mua hàng/bếp/kho/tài chính (cùng từ vựng với
-- 20261212170000 và 20261212120000). Phần còn lại giữ nguyên bản production (đối chiếu pg_get_functiondef
-- 2026-12-13): idempotency, search_path, quyền gọi (authenticated có, anon không).
-- Hoàn tác: create or replace lại hàm không có khối has_any_role (thân hàm trong 20261212090000).

create or replace function public.fn_create_po_from_requisition_v2(p_items jsonb, p_idempotency_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := trim(coalesce(p_idempotency_key, ''));
  v_cached jsonb;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if not public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','KHO','BEP','CHEF','FINANCE','KETOAN','ACCOUNTANT']) then
    raise exception 'Không đủ quyền lập đơn đặt hàng' using errcode = '42501';
  end if;
  if v_key = '' then
    raise exception 'Thiếu khoá idempotency';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Danh sách nguyên liệu trống';
  end if;

  v_cached := public._hnm_idem_claim('fn_create_po_from_requisition_v2', v_uid::text, v_key, md5(p_items::text));
  if v_cached is not null then
    return v_cached;
  end if;

  v_result := public.fn_create_po_from_requisition(p_items);

  perform public._hnm_idem_store('fn_create_po_from_requisition_v2', v_uid::text, v_key, v_result);
  return v_result;
end;
$$;

revoke all on function public.fn_create_po_from_requisition_v2(jsonb, text) from public, anon;
grant execute on function public.fn_create_po_from_requisition_v2(jsonb, text) to authenticated;
