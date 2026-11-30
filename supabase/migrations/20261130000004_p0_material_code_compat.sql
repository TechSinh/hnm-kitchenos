-- Migration P0.7: Ho tro material_code tu phieu dat hang & ma tam chua co trong hnm_ingredients
BEGIN;

CREATE OR REPLACE FUNCTION public.fn_allocate_requisitions(
  p_requisition_id uuid,
  p_allocations jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req        public.hnm_ingredient_requisitions%ROWTYPE;
  v_elem       jsonb;
  v_ing_code   varchar;
  v_from_stock numeric;
  v_order_more numeric;
  v_ing        public.hnm_ingredients%ROWTYPE;
  v_avail      numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public._hnm_has_warehouse_control_role() THEN
    RAISE EXCEPTION 'Forbidden: khong du quyen phan bo phieu dat hang';
  END IF;

  SELECT * INTO v_req
  FROM public.hnm_ingredient_requisitions
  WHERE id = p_requisition_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Khong tim thay phieu dat hang: %', p_requisition_id;
  END IF;

  IF v_req.fulfillment_status IN ('ISSUED', 'RECEIVED_BY_DEPT') THEN
    RAISE EXCEPTION 'Phieu % da xuat kho (%), khong the phan bo lai',
      v_req.requisition_code, v_req.fulfillment_status;
  END IF;

  IF p_allocations IS NULL OR jsonb_typeof(p_allocations) <> 'array' THEN
    RAISE EXCEPTION 'p_allocations phai la mang JSON';
  END IF;

  -- Hoan tra reserved_qty cu neu phieu nay da tung ALLOCATED truoc do
  IF v_req.fulfillment_status = 'ALLOCATED' AND jsonb_array_length(COALESCE(v_req.allocated_items, '[]'::jsonb)) > 0 THEN
    FOR v_elem IN SELECT * FROM jsonb_array_elements(v_req.allocated_items)
    LOOP
      v_ing_code := NULLIF(TRIM(COALESCE(
        v_elem->>'ingredient_id',
        v_elem->>'material_code',
        v_elem->>'ingredient_code',
        ''
      )), '')::varchar;
      v_from_stock := COALESCE((v_elem->>'from_stock_qty')::numeric, 0);

      IF v_ing_code IS NOT NULL AND v_from_stock > 0 THEN
        UPDATE public.hnm_ingredients
        SET reserved_qty = GREATEST(0, COALESCE(reserved_qty, 0) - v_from_stock),
            updated_at = now()
        WHERE ingredient_id = v_ing_code;
      END IF;
    END LOOP;
  END IF;

  -- Khoa tung nguyen lieu co trong danh muc, kiem tra ton kha dung va giu cho phieu nay
  FOR v_elem IN SELECT * FROM jsonb_array_elements(p_allocations)
  LOOP
    v_ing_code := NULLIF(TRIM(COALESCE(
      v_elem->>'ingredient_id',
      v_elem->>'material_code',
      v_elem->>'ingredient_code',
      ''
    )), '')::varchar;
    v_from_stock := COALESCE((v_elem->>'from_stock_qty')::numeric, 0);
    v_order_more := COALESCE((v_elem->>'order_more_qty')::numeric, 0);

    IF v_ing_code IS NULL THEN
      RAISE EXCEPTION 'Thieu ma nguyen lieu (ingredient_id / material_code) trong danh sach phan bo';
    END IF;
    IF v_from_stock < 0 OR v_order_more < 0 THEN
      RAISE EXCEPTION 'So luong phan bo phai >= 0 cho %', v_ing_code;
    END IF;

    SELECT * INTO v_ing
    FROM public.hnm_ingredients
    WHERE ingredient_id = v_ing_code
    FOR UPDATE;

    IF NOT FOUND THEN
      IF v_from_stock > 0 THEN
        RAISE EXCEPTION 'Ma % chua co trong danh muc kho (hnm_ingredients), khong the xuat tu kho', v_ing_code;
      END IF;
      CONTINUE;
    END IF;

    v_avail := COALESCE(v_ing.stock_quantity, 0) - COALESCE(v_ing.reserved_qty, 0);
    IF v_from_stock > v_avail THEN
      RAISE EXCEPTION 'Khong du ton kha dung cho % (xuat kho %, kha dung %)',
        v_ing_code, v_from_stock, v_avail;
    END IF;

    IF v_from_stock > 0 THEN
      UPDATE public.hnm_ingredients
      SET reserved_qty = COALESCE(reserved_qty, 0) + v_from_stock,
          updated_at = now()
      WHERE ingredient_id = v_ing_code;
    END IF;
  END LOOP;

  UPDATE public.hnm_ingredient_requisitions
  SET allocated_items = p_allocations,
      fulfillment_status = 'ALLOCATED',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  WHERE id = p_requisition_id;

  RETURN jsonb_build_object(
    'success', true,
    'requisition_id', p_requisition_id,
    'fulfillment_status', 'ALLOCATED'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_create_issues_from_allocation(
  p_requisition_id uuid,
  p_warehouse varchar DEFAULT 'Kho khô',
  p_export_date date DEFAULT CURRENT_DATE,
  p_idempotency_key uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req           public.hnm_ingredient_requisitions%ROWTYPE;
  v_wh            varchar;
  v_export_items  jsonb := '[]'::jsonb;
  v_elem          jsonb;
  v_ing_code      varchar;
  v_from_stock    numeric;
  v_export_code   varchar;
  v_issue_res     jsonb;
  v_issue_id      uuid;
  v_new_issue_ids uuid[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public._hnm_has_warehouse_control_role() THEN
    RAISE EXCEPTION 'Forbidden: khong du quyen phat hanh lenh xuat kho';
  END IF;

  v_wh := NULLIF(TRIM(COALESCE(p_warehouse, '')), '')::varchar;
  IF v_wh IS NULL THEN
    RAISE EXCEPTION 'p_warehouse khong duoc de trong';
  END IF;

  SELECT * INTO v_req
  FROM public.hnm_ingredient_requisitions
  WHERE id = p_requisition_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Khong tim thay phieu dat hang: %', p_requisition_id;
  END IF;

  IF v_req.fulfillment_status IN ('ISSUED', 'RECEIVED_BY_DEPT') THEN
    RAISE EXCEPTION 'Phieu % da duoc phat hanh xuat kho truoc do (%)',
      v_req.requisition_code, v_req.fulfillment_status;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'ingredient_id', COALESCE(elem->>'ingredient_id', elem->>'material_code', elem->>'ingredient_code'),
        'quantity', COALESCE((elem->>'from_stock_qty')::numeric, 0)
      )
    ) FILTER (
      WHERE NULLIF(TRIM(COALESCE(elem->>'ingredient_id', elem->>'material_code', elem->>'ingredient_code', '')), '') IS NOT NULL
        AND COALESCE((elem->>'from_stock_qty')::numeric, 0) > 0
    ),
    '[]'::jsonb
  )
  INTO v_export_items
  FROM jsonb_array_elements(COALESCE(v_req.allocated_items, '[]'::jsonb)) AS elem;

  IF jsonb_array_length(v_export_items) = 0 THEN
    RAISE EXCEPTION 'Phieu % khong co dong xuat kho (from_stock_qty > 0)', p_requisition_id;
  END IF;

  v_export_code := ('PX-' || COALESCE(NULLIF(TRIM(v_req.dept_code), ''), 'TO') || '-' || to_char(now(), 'YYMMDD-HH24MISS'))::varchar;

  v_issue_res := public.fn_issue_ingredient_batch(
    COALESCE(p_idempotency_key, gen_random_uuid()),
    v_export_code,
    COALESCE(p_export_date, v_req.usage_date, CURRENT_DATE),
    'DEPT_REQUISITION',
    format('Xuat theo phieu %s (%s - %s)', v_req.requisition_code, v_req.dept_code, v_req.dept_name),
    v_wh,
    v_export_items
  );

  v_issue_id := NULLIF(v_issue_res->>'issue_id', '')::uuid;
  IF v_issue_id IS NULL THEN
    RAISE EXCEPTION 'Khong lay duoc issue_id tu fn_issue_ingredient_batch: %', v_issue_res;
  END IF;

  UPDATE public.hnm_stock_issues
  SET requisition_id = v_req.id,
      dept_code = v_req.dept_code
  WHERE id = v_issue_id;

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_export_items)
  LOOP
    v_ing_code := (v_elem->>'ingredient_id')::varchar;
    v_from_stock := COALESCE((v_elem->>'quantity')::numeric, 0);
    IF v_ing_code IS NOT NULL AND v_from_stock > 0 THEN
      UPDATE public.hnm_ingredients
      SET reserved_qty = GREATEST(0, COALESCE(reserved_qty, 0) - v_from_stock),
          updated_at = now()
      WHERE ingredient_id = v_ing_code;
    END IF;
  END LOOP;

  SELECT ARRAY(
    SELECT DISTINCT x
    FROM unnest(COALESCE(v_req.issue_ids, '{}'::uuid[]) || ARRAY[v_issue_id]) AS x
    WHERE x IS NOT NULL
  ) INTO v_new_issue_ids;

  UPDATE public.hnm_ingredient_requisitions
  SET issue_ids = v_new_issue_ids,
      fulfillment_status = 'ISSUED',
      updated_at = now()
  WHERE id = v_req.id;

  RETURN jsonb_build_object(
    'success', true,
    'requisition_id', v_req.id,
    'issue_id', v_issue_id,
    'export_code', v_issue_res->>'export_code',
    'total_amount', COALESCE((v_issue_res->>'total_amount')::numeric, 0),
    'fulfillment_status', 'ISSUED'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_dept_confirm_receipt(
  p_requisition_id uuid,
  p_stock_issue_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req        public.hnm_ingredient_requisitions%ROWTYPE;
  v_elem       jsonb;
  v_ing_code   varchar;
  v_from_stock numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_req
  FROM public.hnm_ingredient_requisitions
  WHERE id = p_requisition_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Khong tim thay phieu dat hang: %', p_requisition_id;
  END IF;

  IF v_req.fulfillment_status = 'ALLOCATED' THEN
    FOR v_elem IN SELECT * FROM jsonb_array_elements(COALESCE(v_req.allocated_items, '[]'::jsonb))
    LOOP
      v_ing_code := NULLIF(TRIM(COALESCE(
        v_elem->>'ingredient_id',
        v_elem->>'material_code',
        v_elem->>'ingredient_code',
        ''
      )), '')::varchar;
      v_from_stock := COALESCE((v_elem->>'from_stock_qty')::numeric, 0);

      IF v_ing_code IS NOT NULL AND v_from_stock > 0 THEN
        UPDATE public.hnm_ingredients
        SET reserved_qty = GREATEST(0, COALESCE(reserved_qty, 0) - v_from_stock),
            updated_at = now()
        WHERE ingredient_id = v_ing_code;
      END IF;
    END LOOP;
  END IF;

  IF p_stock_issue_id IS NOT NULL THEN
    UPDATE public.hnm_stock_issues
    SET confirmed_by_dept = true,
        confirmed_at = now()
    WHERE id = p_stock_issue_id;
  ELSE
    UPDATE public.hnm_stock_issues
    SET confirmed_by_dept = true,
        confirmed_at = now()
    WHERE requisition_id = p_requisition_id;
  END IF;

  UPDATE public.hnm_ingredient_requisitions
  SET fulfillment_status = 'RECEIVED_BY_DEPT',
      updated_at = now()
  WHERE id = p_requisition_id;

  RETURN jsonb_build_object(
    'success', true,
    'requisition_id', p_requisition_id,
    'fulfillment_status', 'RECEIVED_BY_DEPT'
  );
END;
$$;

COMMIT;