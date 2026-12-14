-- T-0008/T-0012: rà 3 hàm PO cũ (2026-12-12, SQL sống + grep src/supabase/functions/api/scripts/tests).
--  1. fn_receive_purchase_order(uuid, varchar): bản cũ, mã lô random, ghi bảng hnm_*; giao diện gọi bản (uuid, jsonb, text)
--     -> thu hồi quyền bản cũ. (Bản jsonb không đụng tới.)
--  2. fn_receive_po_and_create_debt(...): không ai gọi, dùng bảng cũ (suppliers/supplier_debts đều 0 dòng),
--     nuốt lỗi bằng EXCEPTION WHEN OTHERS -> thu hồi quyền.
--  3. fn_create_po_from_requisition(jsonb): ĐANG được MenuManager.tsx gọi nên chưa thu hồi. Không idempotent
--     (mã PO theo giây, bấm hai lần ra hai PO). Thêm fn_create_po_from_requisition_v2 có khoá idempotency bắt buộc,
--     gọi bản cũ trong cùng giao dịch; thu hồi bản cũ ở migration sau khi người dùng deploy frontend.
--     Giữ nguyên hành vi chọn nhà cung cấp của bản cũ (suppliers limit 1 -> hiện NULL vì bảng rỗng): chốt nhà cung cấp
--     cho PO nháp từ dự trù là quyết định nghiệp vụ, chưa đổi ở đây. Quyền giữ như bản cũ (mọi authenticated).
-- Chỉ thu hồi quyền, không xoá hàm; hoàn tác bằng GRANT EXECUTE.

do $$
declare
  v_sig text;
begin
  foreach v_sig in array array[
    'public.fn_receive_purchase_order(uuid,character varying)',
    'public.fn_receive_po_and_create_debt(text,text,numeric,jsonb,text)'
  ]
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', v_sig);
    end if;
  end loop;
end;
$$;

create or replace function public.fn_create_po_from_requisition_v2(
  p_items jsonb,
  p_idempotency_key text
) returns jsonb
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
