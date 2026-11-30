-- Migration P0: Chuan hoa schema & RPC lien thong Dat hang - Phan bo - Xuat kho FEFO - PO
BEGIN;

-- P0.1: Bo sung cot theo doi phan bo & lien ket tren hnm_ingredient_requisitions
ALTER TABLE public.hnm_ingredient_requisitions
  ADD COLUMN IF NOT EXISTS fulfillment_status text NOT NULL DEFAULT 'SUBMITTED',
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS allocated_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS issue_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS po_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_hnm_req_fulfillment_status'
      AND conrelid = 'public.hnm_ingredient_requisitions'::regclass
  ) THEN
    ALTER TABLE public.hnm_ingredient_requisitions
      ADD CONSTRAINT chk_hnm_req_fulfillment_status
      CHECK (fulfillment_status IN ('SUBMITTED', 'REVIEWED', 'ALLOCATED', 'ISSUED', 'RECEIVED_BY_DEPT'));
  END IF;
END $$;

-- P0.2: Bo sung cot lien ket tren hnm_stock_issues
ALTER TABLE public.hnm_stock_issues
  ADD COLUMN IF NOT EXISTS requisition_id uuid REFERENCES public.hnm_ingredient_requisitions(id),
  ADD COLUMN IF NOT EXISTS dept_code text,
  ADD COLUMN IF NOT EXISTS confirmed_by_dept boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_hnm_stock_issues_requisition_id
  ON public.hnm_stock_issues(requisition_id);

CREATE INDEX IF NOT EXISTS idx_hnm_stock_issues_export_date
  ON public.hnm_stock_issues(export_date);

-- P0.3: Bo sung cot lien ket tren hnm_purchase_orders
ALTER TABLE public.hnm_purchase_orders
  ADD COLUMN IF NOT EXISTS source_type text NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN IF NOT EXISTS requisition_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS fulfillment_status text NOT NULL DEFAULT 'PENDING';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_hnm_po_source_type'
      AND conrelid = 'public.hnm_purchase_orders'::regclass
  ) THEN
    ALTER TABLE public.hnm_purchase_orders
      ADD CONSTRAINT chk_hnm_po_source_type
      CHECK (source_type IN ('MANUAL', 'AUTO_PO', 'FROM_REQUISITION'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_hnm_po_fulfillment_status'
      AND conrelid = 'public.hnm_purchase_orders'::regclass
  ) THEN
    ALTER TABLE public.hnm_purchase_orders
      ADD CONSTRAINT chk_hnm_po_fulfillment_status
      CHECK (fulfillment_status IN ('PENDING', 'SENT_TO_SUPPLIER', 'PARTIALLY_RECEIVED', 'FULLY_RECEIVED'));
  END IF;
END $$;

-- P0.4: Them reserved_qty va cot sinh available_qty tren hnm_ingredients
ALTER TABLE public.hnm_ingredients
  ADD COLUMN IF NOT EXISTS reserved_qty numeric NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_hnm_ingredients_reserved_nonneg'
      AND conrelid = 'public.hnm_ingredients'::regclass
  ) THEN
    ALTER TABLE public.hnm_ingredients
      ADD CONSTRAINT chk_hnm_ingredients_reserved_nonneg
      CHECK (reserved_qty >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'hnm_ingredients'
      AND column_name = 'available_qty'
  ) THEN
    ALTER TABLE public.hnm_ingredients
      ADD COLUMN available_qty numeric GENERATED ALWAYS AS (COALESCE(stock_quantity, 0) - COALESCE(reserved_qty, 0)) STORED;
  END IF;
END $$;

-- Ham noi bo kiem tra quyen ke toan kho / quan ly su dung dung public.has_any_role & user_roles
CREATE OR REPLACE FUNCTION public._hnm_has_warehouse_control_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_any_role(ARRAY['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN', 'WAREHOUSE', 'KHO']);
$$;

-- P0.5a: Chot phan bo nhu cau tu Ke toan kho & giu ton kha dung (reserved_qty)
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
    RAISE EXCEPTION 'Phieu % da xuat kho (%), khong the phan bo lai', v_req.requisition_code, v_req.fulfillment_status;
  END IF;

  IF p_allocations IS NULL OR jsonb_typeof(p_allocations) <> 'array' THEN
    RAISE EXCEPTION 'p_allocations phai la mang JSON';
  END IF;

  -- Hoan tra reserved_qty cu neu phieu nay da tung ALLOCATED truoc do
  IF v_req.fulfillment_status = 'ALLOCATED' AND jsonb_array_length(COALESCE(v_req.allocated_items, '[]'::jsonb)) > 0 THEN
    FOR v_elem IN SELECT * FROM jsonb_array_elements(v_req.allocated_items)
    LOOP
      v_ing_code := NULLIF(TRIM(COALESCE(v_elem->>'ingredient_id', v_elem->>'ingredient_code', '')), '')::varchar;
      v_from_stock := COALESCE((v_elem->>'from_stock_qty')::numeric, 0);
      IF v_ing_code IS NOT NULL AND v_from_stock > 0 THEN
        UPDATE public.hnm_ingredients
        SET reserved_qty = GREATEST(0, COALESCE(reserved_qty, 0) - v_from_stock),
            updated_at = now()
        WHERE ingredient_id = v_ing_code;
      END IF;
    END LOOP;
  END IF;

  -- Khoa tung nguyen lieu, kiem tra ton kha dung va giu cho phieu nay
  FOR v_elem IN SELECT * FROM jsonb_array_elements(p_allocations)
  LOOP
    v_ing_code := NULLIF(TRIM(COALESCE(v_elem->>'ingredient_id', v_elem->>'ingredient_code', '')), '')::varchar;
    v_from_stock := COALESCE((v_elem->>'from_stock_qty')::numeric, 0);
    v_order_more := COALESCE((v_elem->>'order_more_qty')::numeric, 0);

    IF v_ing_code IS NULL THEN
      RAISE EXCEPTION 'Thieu ingredient_id trong danh sach phan bo';
    END IF;
    IF v_from_stock < 0 OR v_order_more < 0 THEN
      RAISE EXCEPTION 'So luong phan bo phai >= 0 cho %', v_ing_code;
    END IF;

    SELECT * INTO v_ing
    FROM public.hnm_ingredients
    WHERE ingredient_id = v_ing_code
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Khong tim thay nguyen lieu: %', v_ing_code;
    END IF;

    v_avail := COALESCE(v_ing.stock_quantity, 0) - COALESCE(v_ing.reserved_qty, 0);
    IF v_from_stock > v_avail THEN
      RAISE EXCEPTION 'Khong du ton kha dung cho % (xuat kho %, kha dung %)', v_ing_code, v_from_stock, v_avail;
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

-- P0.5b: Phat hanh Phieu Xuat Kho tu phan bo (goi fn_issue_ingredient_batch theo FEFO)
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
    RAISE EXCEPTION 'Phieu % da duoc phat hanh xuat kho truoc do (%)', v_req.requisition_code, v_req.fulfillment_status;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'ingredient_id', COALESCE(elem->>'ingredient_id', elem->>'ingredient_code'),
        'quantity', COALESCE((elem->>'from_stock_qty')::numeric, 0)
      )
    ) FILTER (
      WHERE NULLIF(TRIM(COALESCE(elem->>'ingredient_id', elem->>'ingredient_code', '')), '') IS NOT NULL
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

  -- Giai phong phan reserved_qty tuong ung voi so luong da tru kho thuc te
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

-- P0.5c: Sinh Don Mua Hang (PO) tu phan thieu (order_more_qty > 0), gom theo NCC
CREATE OR REPLACE FUNCTION public.fn_create_po_from_deficit(
  p_requisition_ids uuid[],
  p_target_delivery_date date DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_supplier_rec     RECORD;
  v_po_id            uuid;
  v_po_code          varchar;
  v_total_amt        numeric := 0;
  v_created_po_ids   uuid[] := '{}'::uuid[];
  v_created_po_codes text[] := '{}'::text[];
  v_req_id           uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public._hnm_has_warehouse_control_role() THEN
    RAISE EXCEPTION 'Forbidden: khong du quyen tao PO tu nhu cau thieu';
  END IF;

  IF p_requisition_ids IS NULL OR array_length(p_requisition_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'p_requisition_ids khong duoc rong';
  END IF;

  CREATE TEMP TABLE IF NOT EXISTS tmp_po_deficit_lines (
    supplier_name text NOT NULL,
    ingredient_id varchar NOT NULL,
    deficit_qty numeric NOT NULL,
    unit_price numeric NOT NULL
  ) ON COMMIT DROP;

  TRUNCATE TABLE tmp_po_deficit_lines;

  INSERT INTO tmp_po_deficit_lines (supplier_name, ingredient_id, deficit_qty, unit_price)
  SELECT
    COALESCE(NULLIF(TRIM(ing.supplier_name), ''), 'NCC CHUA PHAN LOAI') AS supplier_name,
    (elem->>'ingredient_id')::varchar AS ingredient_id,
    SUM(COALESCE((elem->>'order_more_qty')::numeric, 0)) AS deficit_qty,
    COALESCE(ing.standard_price, 0) AS unit_price
  FROM public.hnm_ingredient_requisitions req
  CROSS JOIN LATERAL jsonb_array_elements(COALESCE(req.allocated_items, '[]'::jsonb)) AS elem
  JOIN public.hnm_ingredients ing
    ON ing.ingredient_id = (elem->>'ingredient_id')::varchar
  WHERE req.id = ANY(p_requisition_ids)
    AND NULLIF(TRIM(COALESCE(elem->>'ingredient_id', '')), '') IS NOT NULL
    AND COALESCE((elem->>'order_more_qty')::numeric, 0) > 0
  GROUP BY
    COALESCE(NULLIF(TRIM(ing.supplier_name), ''), 'NCC CHUA PHAN LOAI'),
    (elem->>'ingredient_id')::varchar,
    COALESCE(ing.standard_price, 0);

  IF NOT EXISTS (SELECT 1 FROM tmp_po_deficit_lines) THEN
    RAISE EXCEPTION 'Khong co dong can dat them NCC (order_more_qty > 0)';
  END IF;

  FOR v_supplier_rec IN
    SELECT supplier_name, SUM(deficit_qty * unit_price) AS po_total
    FROM tmp_po_deficit_lines
    GROUP BY supplier_name
    ORDER BY supplier_name
  LOOP
    v_po_code := ('PO-' || to_char(now(), 'YYMMDD-HH24MISS') || '-' || SUBSTRING(md5(v_supplier_rec.supplier_name || clock_timestamp()::text), 1, 4))::varchar;
    v_total_amt := COALESCE(v_supplier_rec.po_total, 0);

    INSERT INTO public.hnm_purchase_orders (
      po_code,
      order_date,
      status,
      total_amount,
      supplier_name,
      created_by,
      target_delivery_date,
      notes,
      source_type,
      requisition_ids,
      fulfillment_status
    )
    VALUES (
      v_po_code,
      CURRENT_DATE,
      'DRAFT',
      v_total_amt,
      v_supplier_rec.supplier_name,
      auth.uid(),
      COALESCE(p_target_delivery_date, CURRENT_DATE + 1),
      COALESCE(p_notes, 'PO sinh tu nhu cau thieu phieu dat hang'),
      'FROM_REQUISITION',
      p_requisition_ids,
      'PENDING'
    )
    RETURNING id INTO v_po_id;

    INSERT INTO public.hnm_purchase_order_items (
      po_id,
      ingredient_id,
      suggested_qty,
      ordered_qty,
      unit_price,
      total_price
    )
    SELECT
      v_po_id,
      d.ingredient_id,
      d.deficit_qty,
      d.deficit_qty,
      d.unit_price,
      d.deficit_qty * d.unit_price
    FROM tmp_po_deficit_lines d
    WHERE d.supplier_name = v_supplier_rec.supplier_name;

    v_created_po_ids := array_append(v_created_po_ids, v_po_id);
    v_created_po_codes := array_append(v_created_po_codes, v_po_code);
  END LOOP;

  FOREACH v_req_id IN ARRAY p_requisition_ids
  LOOP
    UPDATE public.hnm_ingredient_requisitions
    SET po_ids = (
          SELECT ARRAY(
            SELECT DISTINCT x
            FROM unnest(COALESCE(po_ids, '{}'::uuid[]) || v_created_po_ids) AS x
            WHERE x IS NOT NULL
          )
        ),
        updated_at = now()
    WHERE id = v_req_id;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'po_ids', v_created_po_ids,
    'po_codes', v_created_po_codes,
    'po_count', COALESCE(array_length(v_created_po_ids, 1), 0)
  );
END;
$$;

-- P0.5d: To xac nhan da nhan hang & dong phieu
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

  -- Neu phieu chua qua buoc ISSUED ma xac nhan truc tiep thi giai phong reserved_qty con lai
  IF v_req.fulfillment_status = 'ALLOCATED' THEN
    FOR v_elem IN SELECT * FROM jsonb_array_elements(COALESCE(v_req.allocated_items, '[]'::jsonb))
    LOOP
      v_ing_code := NULLIF(TRIM(COALESCE(v_elem->>'ingredient_id', v_elem->>'ingredient_code', '')), '')::varchar;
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

-- Cap quyen EXECUTE cho authenticated (anon bi thu hoi)
REVOKE ALL ON FUNCTION public._hnm_has_warehouse_control_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._hnm_has_warehouse_control_role() TO authenticated;

REVOKE ALL ON FUNCTION public.fn_allocate_requisitions(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_allocate_requisitions(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.fn_create_issues_from_allocation(uuid, varchar, date, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_create_issues_from_allocation(uuid, varchar, date, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.fn_create_po_from_deficit(uuid[], date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_create_po_from_deficit(uuid[], date, text) TO authenticated;

REVOKE ALL ON FUNCTION public.fn_dept_confirm_receipt(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_dept_confirm_receipt(uuid, uuid) TO authenticated;

-- P0.6: Bat Supabase Realtime an toan cho 3 bang cot loi
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.hnm_ingredient_requisitions;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.hnm_stock_issues;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.hnm_ingredients;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

COMMIT;