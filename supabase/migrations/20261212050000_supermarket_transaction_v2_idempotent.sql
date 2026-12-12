-- T-0012: fn_supermarket_transaction_v2 - phiếu nhập/xuất kho siêu thị idempotent.
-- Đo production 2026-12-12: hnm_supermarket_transactions có cột product_id/note (không có item_id/notes),
-- nên fn_supermarket_import/fn_supermarket_sale (ghi item_id/notes) sẽ lỗi khi chạy và giao diện không gọi chúng;
-- giao diện chỉ gọi fn_supermarket_transaction. Hai hàm hỏng xử lý ở T-0008, không sửa ở đây.
-- v2: khoá idempotency bắt buộc (cùng người + cùng khoá + cùng nội dung -> trả kết quả cũ), kiểm loại IN/OUT
-- và số lượng > 0 (bản cũ nhận loại lạ và số âm), rồi gọi bản cũ trong cùng giao dịch
-- (bản cũ đã khoá dòng sản phẩm và kiểm tồn khi xuất). Lỗi -> rollback cả khoá, thử lại được.
-- Quyền giữ như bản cũ (mọi authenticated); role thao tác kho là quyết định nghiệp vụ, chưa đổi ở đây.

create or replace function public.fn_supermarket_transaction_v2(
  p_product_id uuid,
  p_supplier_id uuid,
  p_transaction_type text,
  p_quantity numeric,
  p_note text,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := trim(coalesce(p_idempotency_key, ''));
  v_hash text;
  v_cached jsonb;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if v_key = '' then
    raise exception 'Thiếu khoá idempotency';
  end if;
  if p_product_id is null then
    raise exception 'Thiếu sản phẩm';
  end if;
  if p_transaction_type is null or p_transaction_type not in ('IN', 'OUT') then
    raise exception 'Loại phiếu phải là IN hoặc OUT';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Số lượng không hợp lệ';
  end if;

  v_hash := md5(
    p_product_id::text || '|' || coalesce(p_supplier_id::text, '') || '|' || p_transaction_type
    || '|' || p_quantity::text || '|' || coalesce(p_note, '')
  );
  v_cached := public._hnm_idem_claim('fn_supermarket_transaction_v2', v_uid::text, v_key, v_hash);
  if v_cached is not null then
    return v_cached;
  end if;

  v_result := public.fn_supermarket_transaction(
    p_product_id, p_supplier_id, p_transaction_type::character varying, p_quantity, p_note
  );

  perform public._hnm_idem_store('fn_supermarket_transaction_v2', v_uid::text, v_key, v_result);
  return v_result;
end;
$$;

revoke all on function public.fn_supermarket_transaction_v2(uuid, uuid, text, numeric, text, text) from public, anon;
grant execute on function public.fn_supermarket_transaction_v2(uuid, uuid, text, numeric, text, text) to authenticated;
