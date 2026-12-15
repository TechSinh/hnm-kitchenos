-- Thêm FINANCE/KETOAN vào cổng nhập/xuất kho siêu thị (anh Sinh 2026-12-15: người nhập xuất là kế toán siêu thị và trưởng thu ngân).
-- Khớp menu /warehouse (R_WAREHOUSE đã có FINANCE) và quy ước 'FINANCE','KETOAN' ở các cổng khác.
-- CHƯA gồm trưởng thu ngân: chưa có role riêng, thêm CASHIER sẽ mở cho mọi thu ngân (chờ anh quyết).
-- Chỉ đổi danh sách role; create or replace giữ nguyên grant (authenticated). Hoàn tác: viết migration mới đặt lại danh sách cũ.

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
  if not public.has_any_role(array['KHO', 'ADMIN', 'MANAGER', 'FINANCE', 'KETOAN']) then
    raise exception 'Chỉ KHO, ADMIN, MANAGER hoặc kế toán (FINANCE/KETOAN) được lập phiếu nhập/xuất kho siêu thị' using errcode = '42501';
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
