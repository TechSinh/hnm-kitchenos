-- fn_checkout_mart_pos: sửa 3 điểm yếu ghi ở 20261215080000 (T-0130). Chỉ đổi 3 chỗ, phần còn lại giữ nguyên:
--  1. pg_advisory_xact_lock theo idempotency_key: request trùng cùng lúc trả 'duplicate' thay vì lỗi 23505.
--  2. Duyệt giỏ hàng theo thứ tự product_id: hai đơn đảo thứ tự không deadlock.
--  3. Số lượng không phải số nguyên dương (ví dụ 1.5) báo lỗi rõ thay vì lỗi cast.
-- CHƯA áp production, CHƯA /kiem-migration. Hoàn tác: docs/rollback/20261216040000_fix_fn_checkout_mart_pos_concurrency.undo.sql.
begin;

CREATE OR REPLACE FUNCTION public.fn_checkout_mart_pos(p_idempotency_key text, p_method text, p_amount_collected numeric, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_idem_uuid uuid;
  v_existing record;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_total numeric := 0;
  v_items_json jsonb := '[]'::jsonb;
  v_tx_code text;
  v_method text := UPPER(COALESCE(NULLIF(TRIM(p_method), ''), 'CASH'));
BEGIN
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,CASHIER,KHO,WAREHOUSE}'::text[]) then raise exception 'Không đủ quyền' using errcode = '42501'; end if;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Bạn cần đăng nhập để thực hiện thanh toán POS.';
  END IF;

  IF p_idempotency_key IS NULL OR LENGTH(TRIM(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'Thiếu mã chống trùng giao dịch (idempotency_key).';
  END IF;

  BEGIN
    v_idem_uuid := TRIM(p_idempotency_key)::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Mã chống trùng giao dịch không đúng định dạng UUID.';
  END;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Giỏ hàng trống, không thể thanh toán.';
  END IF;

  -- Khoá theo idempotency_key: hai request trùng cùng lúc xếp hàng, request sau thấy đơn đã có và trả 'duplicate' (không lỗi 23505).
  PERFORM pg_advisory_xact_lock(hashtextextended('fn_checkout_mart_pos:' || v_idem_uuid::text, 0));

  -- Chống thanh toán trùng: so sánh chuẩn uuid = uuid
  SELECT transaction_code, total_gross_amount
  INTO v_existing
  FROM public.sales_transactions
  WHERE idempotency_key = v_idem_uuid
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'transaction_code', v_existing.transaction_code,
      'total_gross_amount', v_existing.total_gross_amount
    );
  END IF;

  -- Khóa từng dòng sản phẩm (FOR UPDATE), kiểm tra tồn kho và tính tổng tiền từ server
  -- Khoá theo thứ tự product_id để hai đơn đảo thứ tự giỏ hàng không deadlock.
  FOR v_item IN SELECT e FROM jsonb_array_elements(p_items) AS e ORDER BY e->>'product_id'
  LOOP
    IF COALESCE(v_item->>'quantity', '') !~ '^[0-9]{1,6}$' THEN
      RAISE EXCEPTION 'Số lượng phải là số nguyên dương (nhận được: %).', COALESCE(v_item->>'quantity', 'trống');
    END IF;
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Số lượng sản phẩm phải lớn hơn 0.';
    END IF;

    SELECT id, product_name, product_code, selling_price, stock_quantity, unit
    INTO v_prod
    FROM public.hnm_products
    WHERE id::text = (v_item->>'product_id')
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm trong kho Siêu thị (ID: %).', v_item->>'product_id';
    END IF;

    IF COALESCE(v_prod.stock_quantity, 0) < v_qty THEN
      RAISE EXCEPTION 'Sản phẩm "%" chỉ còn % % trong kho, không đủ bán %.',
        v_prod.product_name, COALESCE(v_prod.stock_quantity, 0), COALESCE(v_prod.unit, ''), v_qty;
    END IF;

    UPDATE public.hnm_products
    SET stock_quantity = COALESCE(stock_quantity, 0) - v_qty
    WHERE id = v_prod.id;

    v_total := v_total + (COALESCE(v_prod.selling_price, 0) * v_qty);

    v_items_json := v_items_json || jsonb_build_object(
      'id', v_prod.id,
      'sku', v_prod.product_code,
      'name', v_prod.product_name,
      'price', COALESCE(v_prod.selling_price, 0),
      'quantity', v_qty,
      'total', COALESCE(v_prod.selling_price, 0) * v_qty
    );
  END LOOP;

  IF v_method = 'CASH' AND COALESCE(p_amount_collected, 0) < v_total THEN
    RAISE EXCEPTION 'Số tiền khách đưa (%) nhỏ hơn tổng thanh toán (%).', p_amount_collected, v_total;
  END IF;

  v_tx_code := 'POS-T1-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYMMDD-HH24MISS') || '-' || SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 4);

  INSERT INTO public.sales_transactions (
    transaction_code,
    method,
    total_gross_amount,
    amount_collected,
    status,
    customer_type,
    floor,
    location,
    created_by,
    items_json,
    idempotency_key
  ) VALUES (
    v_tx_code,
    v_method,
    v_total,
    CASE WHEN v_method = 'CASH' THEN COALESCE(p_amount_collected, v_total) ELSE v_total END,
    'COMPLETED',
    'RETAIL',
    1,
    'Siêu thị T1',
    v_user_id,
    v_items_json,
    v_idem_uuid
  );

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'transaction_code', v_tx_code,
    'total_gross_amount', v_total
  );
END;
$function$;

revoke all on function public.fn_checkout_mart_pos(text, text, numeric, jsonb) from public, anon;
grant execute on function public.fn_checkout_mart_pos(text, text, numeric, jsonb) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
