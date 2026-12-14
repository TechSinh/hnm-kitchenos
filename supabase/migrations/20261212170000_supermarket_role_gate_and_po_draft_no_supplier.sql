-- Hai quyết định nghiệp vụ còn mở, chốt theo đề xuất tốt nhất của Claude (người dùng uỷ quyền "làm hết", 2026-12-12):
--  1. Nhập/xuất kho siêu thị (fn_supermarket_transaction_v2): chỉ KHO, ADMIN, MANAGER (cùng nhóm vận hành kho như kiểm kê).
--     Trước đây mọi người dùng đã đăng nhập đều ghi được.
--  2. PO nháp từ dự trù (fn_create_po_from_requisition): bỏ cách chọn nhà cung cấp "suppliers limit 1" (tuỳ tiện: khi bảng
--     suppliers có dữ liệu sẽ gán nhầm nhà cung cấp). PO nháp ra với supplier_id NULL (cột cho phép NULL, hiện cũng đang NULL
--     vì suppliers rỗng); chọn nhà cung cấp khi rà PO. Chỉ đổi đúng phần chọn nhà cung cấp, còn lại giữ nguyên;
--     create or replace giữ nguyên grant (bản cũ đã thu hồi, chỉ v2 gọi được qua chủ hàm).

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
  if not public.has_any_role(array['KHO', 'ADMIN', 'MANAGER']) then
    raise exception 'Chỉ KHO, ADMIN hoặc MANAGER được lập phiếu nhập/xuất kho siêu thị' using errcode = '42501';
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

create or replace function public.fn_create_po_from_requisition(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
    v_po_id uuid;
    v_po_code varchar(50);
    v_item jsonb;
    v_total numeric := 0;
    v_ing_id varchar;
begin
    v_po_code := 'PR-' || to_char(now(), 'YYMMDD-HH24MISS');

    -- PO nháp: chưa gán nhà cung cấp (supplier_id NULL), chọn khi rà PO.
    insert into purchase_orders (
        po_code,
        supplier_id,
        order_date,
        status,
        total_amount
    )
    values (
        v_po_code,
        null,
        current_date,
        'DRAFT',
        0
    )
    returning po_id into v_po_id;

    for v_item in select * from jsonb_array_elements(p_items)
    loop
        select ingredient_id into v_ing_id from ingredients where item_name = v_item->>'ingredient_name' limit 1;

        insert into purchase_order_details (
            po_id,
            ingredient_id,
            quantity,
            unit_price,
            total_price
        )
        values (
            v_po_id,
            v_ing_id,
            (v_item->>'quantity')::numeric,
            (v_item->>'unit_price')::numeric,
            (v_item->>'total_price')::numeric
        );
        v_total := v_total + (v_item->>'total_price')::numeric;
    end loop;

    update purchase_orders set total_amount = v_total where po_id = v_po_id;

    return jsonb_build_object('success', true, 'po_code', v_po_code, 'po_id', v_po_id);
end;
$function$;
