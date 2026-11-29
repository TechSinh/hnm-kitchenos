BEGIN;

-- 1. Tra cứu báo cáo thức ăn thừa theo ngày và phiên trạm hợp lệ
CREATE OR REPLACE FUNCTION public.fn_kiosk_list_leftover_meals(
  p_station_code text,
  p_session_token text,
  p_report_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_rows jsonb;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'TRAM_NU_HANG', 'DOI_SOAT_THUC_AN_THUA', 'APPROVE_KE_TOAN', 'APPROVE_TQL'
  ) AND COALESCE(v_station.allowed_module, '') NOT IN ('QA_COUNTER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền xem dữ liệu thức ăn thừa', v_station.station_code;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY m.created_at DESC), '[]'::jsonb)
  INTO v_rows
  FROM public.hnm_leftover_meals m
  WHERE m.report_date = COALESCE(p_report_date, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);

  RETURN jsonb_build_object('success', true, 'data', v_rows);
END;
$$;

-- 2. Tạo báo cáo thức ăn thừa qua phiên trạm hợp lệ
CREATE OR REPLACE FUNCTION public.fn_kiosk_create_leftover_meal(
  p_station_code text,
  p_session_token text,
  p_report_date date,
  p_floor_code text,
  p_meal_session text,
  p_leftover_category text,
  p_weight_kg numeric,
  p_reported_by text,
  p_notes text DEFAULT ''::text,
  p_evidence_url text DEFAULT ''::text,
  p_stream_type text DEFAULT 'TYPE_1_CANTEEN'::text,
  p_sub_reason text DEFAULT NULL::text,
  p_drive_file_url text DEFAULT NULL::text,
  p_drive_file_path text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_inserted public.hnm_leftover_meals%ROWTYPE;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'TRAM_NU_HANG', 'DOI_SOAT_THUC_AN_THUA', 'APPROVE_KE_TOAN', 'APPROVE_TQL'
  ) AND COALESCE(v_station.allowed_module, '') NOT IN ('QA_COUNTER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền ghi báo cáo thức ăn thừa', v_station.station_code;
  END IF;

  IF p_weight_kg IS NULL OR p_weight_kg <= 0 THEN
    RAISE EXCEPTION 'Số cân thực dư phải lớn hơn 0';
  END IF;

  IF NULLIF(btrim(COALESCE(p_floor_code, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu thông tin khu vực / tầng';
  END IF;

  IF NULLIF(btrim(COALESCE(p_leftover_category, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu phân loại dư thừa';
  END IF;

  INSERT INTO public.hnm_leftover_meals (
    report_date,
    floor_code,
    meal_session,
    leftover_category,
    weight_kg,
    reported_by,
    notes,
    evidence_url,
    status,
    stream_type,
    sub_reason,
    drive_file_url,
    drive_file_path
  )
  VALUES (
    COALESCE(p_report_date, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
    btrim(p_floor_code),
    COALESCE(NULLIF(btrim(COALESCE(p_meal_session, '')), ''), 'SESSION_05'),
    btrim(p_leftover_category),
    p_weight_kg,
    COALESCE(NULLIF(btrim(COALESCE(p_reported_by, '')), ''), 'Nhân viên ca'),
    COALESCE(p_notes, ''::text),
    COALESCE(p_evidence_url, ''::text),
    'SUBMITTED',
    COALESCE(NULLIF(btrim(COALESCE(p_stream_type, '')), ''), 'TYPE_1_CANTEEN'),
    NULLIF(btrim(COALESCE(p_sub_reason, '')), ''),
    NULLIF(btrim(COALESCE(p_drive_file_url, '')), ''),
    NULLIF(btrim(COALESCE(p_drive_file_path, '')), '')
  )
  RETURNING * INTO v_inserted;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload
  )
  VALUES (
    v_station.station_code,
    COALESCE(NULLIF(btrim(COALESCE(p_reported_by, '')), ''), 'Nhân viên ca'),
    'CREATE_LEFTOVER_MEAL',
    v_inserted.id::text,
    jsonb_build_object(
      'report_date', v_inserted.report_date,
      'stream_type', v_inserted.stream_type,
      'weight_kg', v_inserted.weight_kg
    )
  );

  RETURN jsonb_build_object('success', true, 'data', to_jsonb(v_inserted));
END;
$$;

-- 3. Đọc danh mục nguyên vật liệu cho phiên trạm hợp lệ
CREATE OR REPLACE FUNCTION public.fn_kiosk_list_ingredients(
  p_station_code text,
  p_session_token text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_rows jsonb;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'DAT_HANG_NVL', 'KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA', 'BEP_BENH_LY'
  ) AND COALESCE(v_station.allowed_module, '') NOT IN ('INGREDIENT_ORDER', 'KITCHEN_DIET') THEN
    RAISE EXCEPTION 'Trạm % không có quyền đọc danh mục nguyên vật liệu', v_station.station_code;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'ingredient_id', i.ingredient_id,
      'item_name', i.item_name,
      'unit', i.unit,
      'stock_quantity', i.stock_quantity,
      'min_stock_level', i.min_stock_level,
      'standard_price', i.standard_price,
      'supplier_name', i.supplier_name,
      'storage_type', i.storage_type,
      'is_active', i.is_active
    )
    ORDER BY i.item_name ASC
  ), '[]'::jsonb)
  INTO v_rows
  FROM public.hnm_ingredients i
  WHERE COALESCE(i.is_active, true) IS NOT FALSE;

  RETURN jsonb_build_object('success', true, 'data', v_rows);
END;
$$;

-- 4. Tra cứu phiếu đặt hàng NVL qua phiên trạm
CREATE OR REPLACE FUNCTION public.fn_kiosk_list_requisitions(
  p_station_code text,
  p_session_token text,
  p_usage_date date DEFAULT NULL::date,
  p_dept_code text DEFAULT NULL::text,
  p_limit integer DEFAULT 50
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_rows jsonb;
  v_safe_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'DAT_HANG_NVL', 'KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA'
  ) AND COALESCE(v_station.allowed_module, '') <> 'INGREDIENT_ORDER' THEN
    RAISE EXCEPTION 'Trạm % không có quyền xem phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  IF p_usage_date IS NOT NULL THEN
    SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r.created_at DESC), '[]'::jsonb)
    INTO v_rows
    FROM (
      SELECT *
      FROM public.hnm_ingredient_requisitions
      WHERE usage_date = p_usage_date
        AND (NULLIF(btrim(COALESCE(p_dept_code, '')), '') IS NULL OR dept_code = btrim(p_dept_code))
      ORDER BY created_at DESC
      LIMIT v_safe_limit
    ) r;
  ELSE
    SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r.created_at DESC), '[]'::jsonb)
    INTO v_rows
    FROM (
      SELECT *
      FROM public.hnm_ingredient_requisitions
      WHERE (NULLIF(btrim(COALESCE(p_dept_code, '')), '') IS NULL OR dept_code = btrim(p_dept_code))
      ORDER BY created_at DESC
      LIMIT v_safe_limit
    ) r;
  END IF;

  RETURN jsonb_build_object('success', true, 'data', v_rows);
END;
$$;

-- 5. Tạo phiếu đặt hàng NVL qua phiên trạm hợp lệ
CREATE OR REPLACE FUNCTION public.fn_kiosk_create_requisition(
  p_station_code text,
  p_session_token text,
  p_usage_date date,
  p_delivery_time text,
  p_meal_session text,
  p_dept_code text,
  p_dept_name text,
  p_requester_name text,
  p_menu_summary jsonb DEFAULT '[]'::jsonb,
  p_items jsonb DEFAULT '[]'::jsonb,
  p_general_notes text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_items jsonb := COALESCE(p_items, '[]'::jsonb);
  v_item_count integer := 0;
  v_inserted public.hnm_ingredient_requisitions%ROWTYPE;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'DAT_HANG_NVL', 'KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA'
  ) AND COALESCE(v_station.allowed_module, '') <> 'INGREDIENT_ORDER' THEN
    RAISE EXCEPTION 'Trạm % không có quyền gửi phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  IF p_usage_date IS NULL THEN
    RAISE EXCEPTION 'Thiếu ngày sử dụng nguyên vật liệu';
  END IF;

  IF NULLIF(btrim(COALESCE(p_dept_code, '')), '') IS NULL OR NULLIF(btrim(COALESCE(p_dept_name, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu thông tin tổ / bộ phận đặt hàng';
  END IF;

  IF NULLIF(btrim(COALESCE(p_requester_name, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu họ tên người gửi phiếu';
  END IF;

  IF jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Phiếu đặt hàng phải có ít nhất 1 dòng nguyên liệu';
  END IF;

  v_item_count := jsonb_array_length(v_items);

  INSERT INTO public.hnm_ingredient_requisitions (
    usage_date,
    delivery_time,
    meal_session,
    dept_code,
    dept_name,
    requester_name,
    menu_summary,
    items,
    total_items_count,
    status,
    general_notes,
    drive_personal_synced,
    drive_company_synced
  )
  VALUES (
    p_usage_date,
    COALESCE(NULLIF(btrim(COALESCE(p_delivery_time, '')), ''), '05:30'),
    COALESCE(NULLIF(btrim(COALESCE(p_meal_session, '')), ''), 'ALL_DAY'),
    btrim(p_dept_code),
    btrim(p_dept_name),
    btrim(p_requester_name),
    COALESCE(p_menu_summary, '[]'::jsonb),
    v_items,
    v_item_count,
    'SUBMITTED',
    COALESCE(p_general_notes, ''::text),
    false,
    false
  )
  RETURNING * INTO v_inserted;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload
  )
  VALUES (
    v_station.station_code,
    btrim(p_requester_name),
    'CREATE_INGREDIENT_REQUISITION',
    v_inserted.requisition_code,
    jsonb_build_object(
      'requisition_id', v_inserted.id,
      'dept_code', v_inserted.dept_code,
      'usage_date', v_inserted.usage_date,
      'total_items_count', v_inserted.total_items_count
    )
  );

  RETURN jsonb_build_object('success', true, 'data', to_jsonb(v_inserted));
END;
$$;

-- 6. Cập nhật trạng thái đồng bộ Drive / danh mục / duyệt phiếu đặt hàng NVL qua phiên trạm
CREATE OR REPLACE FUNCTION public.fn_kiosk_update_requisition_sync(
  p_station_code text,
  p_session_token text,
  p_requisition_id uuid,
  p_drive_personal_synced boolean DEFAULT NULL::boolean,
  p_drive_company_synced boolean DEFAULT NULL::boolean,
  p_items jsonb DEFAULT NULL::jsonb,
  p_total_items_count integer DEFAULT NULL::integer,
  p_status text DEFAULT NULL::text,
  p_warehouse_checker text DEFAULT NULL::text,
  p_purchasing_approver text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_updated public.hnm_ingredient_requisitions%ROWTYPE;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code NOT IN (
    'DAT_HANG_NVL', 'KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA'
  ) AND COALESCE(v_station.allowed_module, '') <> 'INGREDIENT_ORDER' THEN
    RAISE EXCEPTION 'Trạm % không có quyền cập nhật phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  IF p_items IS NOT NULL AND v_station.station_code NOT IN ('KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA') THEN
    RAISE EXCEPTION 'Chỉ Kế toán Kho hoặc Tổ Quản lý mới được chỉnh sửa danh sách mặt hàng phiếu';
  END IF;

  UPDATE public.hnm_ingredient_requisitions
  SET
    drive_personal_synced = COALESCE(p_drive_personal_synced, drive_personal_synced),
    drive_company_synced  = COALESCE(p_drive_company_synced, drive_company_synced),
    items                 = COALESCE(p_items, items),
    total_items_count     = COALESCE(p_total_items_count, total_items_count),
    status                = COALESCE(NULLIF(btrim(COALESCE(p_status, '')), ''), status),
    warehouse_checker     = COALESCE(NULLIF(btrim(COALESCE(p_warehouse_checker, '')), ''), warehouse_checker),
    purchasing_approver   = COALESCE(NULLIF(btrim(COALESCE(p_purchasing_approver, '')), ''), purchasing_approver)
  WHERE id = p_requisition_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu đặt hàng %', p_requisition_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'data', to_jsonb(v_updated));
END;
$$;

GRANT EXECUTE ON FUNCTION public.fn_kiosk_list_leftover_meals(text, text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_create_leftover_meal(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_list_ingredients(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_list_requisitions(text, text, date, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_create_requisition(text, text, date, text, text, text, text, text, jsonb, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_update_requisition_sync(text, text, uuid, boolean, boolean, jsonb, integer, text, text, text) TO anon, authenticated;

DROP POLICY IF EXISTS kiosk_anon_insert_hnm_leftover_meals ON public.hnm_leftover_meals;
DROP POLICY IF EXISTS kiosk_anon_select_hnm_leftover_meals ON public.hnm_leftover_meals;
DROP POLICY IF EXISTS kiosk_anon_update_hnm_leftover_meals ON public.hnm_leftover_meals;

DROP POLICY IF EXISTS "Allow insert hnm_ingredient_requisitions" ON public.hnm_ingredient_requisitions;
DROP POLICY IF EXISTS "Allow read hnm_ingredient_requisitions" ON public.hnm_ingredient_requisitions;
DROP POLICY IF EXISTS "Allow update hnm_ingredient_requisitions" ON public.hnm_ingredient_requisitions;

COMMIT;
