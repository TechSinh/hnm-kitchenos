-- 20261116123639_recover_and_fix_fn_transfer_stock.sql
-- Mục đích:
--   (a) Recover body fn_transfer_stock vào git (P1-1 schema drift)
--   (b) Bổ sung validation chống issue rác (P2 bug validate)
-- Chạy idempotent: CREATE OR REPLACE, không đổi signature → supabase db push an toàn

CREATE OR REPLACE FUNCTION public.fn_transfer_stock(
  p_ingredient_id VARCHAR,
  p_from_wh VARCHAR,
  p_to_wh VARCHAR,
  p_qty NUMERIC,
  p_notes TEXT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_issue_id UUID;
    v_remaining NUMERIC := p_qty;
    v_batch RECORD;
    v_take NUMERIC;
    v_code VARCHAR;
BEGIN
    -- VALIDATION (thêm mới — chặn issue rác)
    IF p_qty IS NULL OR p_qty <= 0 THEN
        RAISE EXCEPTION 'Số lượng chuyển phải lớn hơn 0 (nhận được: %)', p_qty;
    END IF;

    IF p_from_wh IS NULL OR p_to_wh IS NULL OR length(trim(p_from_wh)) = 0 OR length(trim(p_to_wh)) = 0 THEN
        RAISE EXCEPTION 'Kho nguồn và kho đích không được rỗng';
    END IF;

    IF p_from_wh = p_to_wh THEN
        RAISE EXCEPTION 'Kho nguồn và kho đích phải khác nhau (nhận được: %)', p_from_wh;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.hnm_ingredients WHERE ingredient_id = p_ingredient_id) THEN
        RAISE EXCEPTION 'Nguyên liệu không tồn tại: %', p_ingredient_id;
    END IF;

    -- LOGIC GỐC (giữ nguyên 100%)
    v_code := 'CK-' || to_char(now(), 'YYMMDD-HH24MISS');

    INSERT INTO public.hnm_stock_issues (export_code, export_date, export_type, warehouse, notes, total_amount, idempotency_key, created_by)
    VALUES (v_code, CURRENT_DATE, 'TRANSFER_T1', p_from_wh, 'Chuyển đến ' || p_to_wh || ': ' || p_notes, 0, gen_random_uuid(), auth.uid())
    RETURNING id INTO v_issue_id;

    FOR v_batch IN
        SELECT id, qty, unit_cost, unit, expiry_date FROM public.hnm_inventory_batches
        WHERE ingredient_id = p_ingredient_id AND warehouse = p_from_wh AND qty > 0
        ORDER BY expiry_date ASC NULLS LAST, created_at ASC
        FOR UPDATE
    LOOP
        EXIT WHEN v_remaining <= 0;
        v_take := LEAST(v_remaining, v_batch.qty);

        UPDATE public.hnm_inventory_batches SET qty = qty - v_take WHERE id = v_batch.id;

        INSERT INTO public.hnm_stock_issue_items (issue_id, ingredient_id, batch_id, quantity, unit_cost, total_cost)
        VALUES (v_issue_id, p_ingredient_id, v_batch.id, v_take, v_batch.unit_cost, v_take * v_batch.unit_cost);

        INSERT INTO public.hnm_inventory_batches (ingredient_id, batch_code, warehouse, qty, unit, expiry_date, unit_cost)
        VALUES (p_ingredient_id, v_batch.id::text || '-T', p_to_wh, v_take, v_batch.unit, v_batch.expiry_date, v_batch.unit_cost);

        v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
        RAISE EXCEPTION 'Kho nguồn không đủ hàng để chuyển! Thiếu %', v_remaining;
    END IF;

    RETURN jsonb_build_object('success', true, 'issue_id', v_issue_id, 'message', 'Chuyển kho thành công');
END;
$function$;