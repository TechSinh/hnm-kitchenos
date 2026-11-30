-- P0 Go-live: Siết các RPC nghiệp vụ Kiosk (báo cơm, phiếu NVL, nhận hàng, nhập kho, bếp bệnh lý, bàn giao khoa).
-- Nguyên tắc: quyền vượt mốc / chốt sổ / duyệt do SERVER xác định từ phiên trạm, không tin cờ do client gửi;
-- người thao tác lấy từ phiên đăng nhập PIN; mọi thao tác ghi đều có nhật ký hnm_station_audit_logs.

-- 1. Báo cơm tổ trưởng
CREATE OR REPLACE FUNCTION public.fn_kiosk_upsert_team_meal_order(
  p_station_code text,
  p_session_token text,
  p_target_date date,
  p_team_code text,
  p_team_name text,
  p_lunch_count integer,
  p_dinner_count integer,
  p_actor_name text,
  p_notes text DEFAULT NULL,
  p_device_info text DEFAULT NULL,
  p_supervisor_override boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_now_vn timestamp := timezone('Asia/Ho_Chi_Minh', now());
  v_cutoff_vn timestamp := ((p_target_date - INTERVAL '1 day')::date + TIME '16:00:00');
  v_is_locked boolean := false;
  v_can_override boolean;
  v_use_override boolean := false;
  v_clean_team_code text := upper(btrim(COALESCE(p_team_code, '')));
  v_clean_team_name text := left(btrim(COALESCE(p_team_name, '')), 80);
  v_actor text;
  v_prev_lunch integer;
  v_prev_dinner integer;
  v_lunch integer := COALESCE(p_lunch_count, 0);
  v_dinner integer := COALESCE(p_dinner_count, 0);
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := COALESCE(public.fn_kiosk_current_actor(), NULLIF(btrim(p_actor_name), ''), 'Tổ trưởng');
  v_can_override := v_station.allowed_module = 'LEFTOVER_APPROVAL' OR public.fn_kiosk_is_master();

  IF v_station.allowed_module NOT IN ('TEAM_MEAL_ORDER', 'LEFTOVER_APPROVAL') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Trạm không có quyền thao tác báo cơm tổ trưởng');
  END IF;

  IF COALESCE(p_supervisor_override, false) AND NOT v_can_override THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Chỉ Kế toán / Tổ Quản lý (PIN kiểm soát) mới được mở điều chỉnh sau giờ chốt 16:00.'
    );
  END IF;
  v_use_override := COALESCE(p_supervisor_override, false) AND v_can_override;

  IF p_target_date IS NULL OR v_clean_team_code = '' OR v_clean_team_name = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Thiếu ngày ăn hoặc thông tin tổ báo cơm');
  END IF;

  IF v_lunch < 0 OR v_dinner < 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số suất ăn không được âm');
  END IF;

  IF v_lunch > 5000 OR v_dinner > 5000 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số suất vượt ngưỡng hợp lý (tối đa 5.000 suất/bữa/tổ). Kiểm tra lại số nhập.');
  END IF;

  IF p_target_date < (v_now_vn::date - 1) OR p_target_date > (v_now_vn::date + 14) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Ngày ăn phải nằm trong khoảng hôm qua đến 14 ngày tới');
  END IF;

  -- Tổ phát sinh: mỗi tên tổ có mã riêng, tránh tổ sau ghi đè tổ trước
  IF v_clean_team_code IN ('OTHER', 'OTHER_CUSTOM') THEN
    v_clean_team_code := 'OTHER_' || upper(left(md5(lower(v_clean_team_name)), 8));
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.hnm_team_meal_orders
    WHERE target_date = p_target_date AND team_code = v_clean_team_code AND status = 'LOCKED'
  ) INTO v_is_locked;

  IF (v_now_vn > v_cutoff_vn OR v_is_locked) AND NOT v_use_override THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Đã quá 16:00 chốt sổ báo cơm ngày ' || to_char(p_target_date, 'DD/MM/YYYY') || '. Cần Quản lý/Kế toán mở điều chỉnh phát sinh.'
    );
  END IF;

  SELECT
    max(portion_count) FILTER (WHERE meal_session = 'LUNCH'),
    max(portion_count) FILTER (WHERE meal_session = 'DINNER')
  INTO v_prev_lunch, v_prev_dinner
  FROM public.hnm_team_meal_orders
  WHERE target_date = p_target_date AND team_code = v_clean_team_code;

  INSERT INTO public.hnm_team_meal_orders (
    target_date, team_code, team_name, meal_session, portion_count, notes, status, submitted_by, submitted_at, updated_at
  )
  VALUES
    (p_target_date, v_clean_team_code, v_clean_team_name, 'LUNCH', v_lunch,
     NULLIF(btrim(COALESCE(p_notes, '')), ''), CASE WHEN v_is_locked THEN 'LOCKED' ELSE 'OPEN' END, v_actor, now(), now()),
    (p_target_date, v_clean_team_code, v_clean_team_name, 'DINNER', v_dinner,
     NULLIF(btrim(COALESCE(p_notes, '')), ''), CASE WHEN v_is_locked THEN 'LOCKED' ELSE 'OPEN' END, v_actor, now(), now())
  ON CONFLICT (target_date, team_code, meal_session) DO UPDATE
  SET team_name = EXCLUDED.team_name,
      portion_count = EXCLUDED.portion_count,
      notes = EXCLUDED.notes,
      submitted_by = EXCLUDED.submitted_by,
      submitted_at = now(),
      updated_at = now();

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, device_info, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    v_actor,
    CASE WHEN v_use_override THEN 'TEAM_MEAL_ORDER_OVERRIDE' ELSE 'TEAM_MEAL_ORDER_SUBMIT' END,
    to_char(p_target_date, 'YYYY-MM-DD') || ':' || v_clean_team_code,
    jsonb_build_object(
      'target_date', p_target_date,
      'team_code', v_clean_team_code,
      'team_name', v_clean_team_name,
      'lunch_count', v_lunch,
      'dinner_count', v_dinner,
      'previous_lunch_count', v_prev_lunch,
      'previous_dinner_count', v_prev_dinner,
      'notes', p_notes
    ),
    left(p_device_info, 300),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  RETURN jsonb_build_object(
    'success', true,
    'target_date', p_target_date,
    'team_code', v_clean_team_code,
    'lunch_count', v_lunch,
    'dinner_count', v_dinner,
    'previous_lunch_count', v_prev_lunch,
    'previous_dinner_count', v_prev_dinner,
    'recorded_by', v_actor,
    'recorded_at', now()
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_lock_team_meal_orders(
  p_station_code text,
  p_session_token text,
  p_target_date date,
  p_actor_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_actor text;
  v_updated integer;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := COALESCE(public.fn_kiosk_current_actor(), NULLIF(btrim(p_actor_name), ''), 'Quản lý');

  IF NOT (v_station.allowed_module = 'LEFTOVER_APPROVAL' OR public.fn_kiosk_is_master()) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Chỉ Kế toán / Tổ Quản lý (trạm Kiểm soát hoặc PIN kiểm soát) mới được chốt sổ báo cơm.'
    );
  END IF;

  IF p_target_date IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Thiếu ngày ăn cần chốt sổ');
  END IF;

  UPDATE public.hnm_team_meal_orders
  SET status = 'LOCKED', locked_at = now(), locked_by = v_actor, updated_at = now()
  WHERE target_date = p_target_date AND status = 'OPEN';
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code, v_actor, 'TEAM_MEAL_ORDER_LOCK', to_char(p_target_date, 'YYYY-MM-DD'),
    jsonb_build_object('target_date', p_target_date, 'locked_rows', v_updated),
    public.fn_kiosk_current_session_id(), public.fn_station_client_ip()
  );

  RETURN jsonb_build_object('success', true, 'target_date', p_target_date, 'locked_rows', v_updated);
END;
$function$;

-- 2. Phiếu đặt hàng NVL: chống trùng, ép trạng thái khởi tạo, ghi nhật ký
ALTER TABLE public.hnm_ingredient_requisitions ADD COLUMN IF NOT EXISTS client_request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS uq_hnm_ingredient_requisitions_client_request
  ON public.hnm_ingredient_requisitions (client_request_id) WHERE client_request_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fn_kiosk_submit_requisition(p_station_code text, p_session_token text, p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_row     public.hnm_ingredient_requisitions%ROWTYPE;
  v_items   jsonb := COALESCE(p_payload->'items', '[]'::jsonb);
  v_request uuid;
  v_actor   text;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := public.fn_kiosk_current_actor();

  IF COALESCE(v_station.allowed_module, '') NOT IN ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền lập phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  BEGIN
    v_request := NULLIF(p_payload->>'client_request_id', '')::uuid;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Mã chống trùng phiếu không hợp lệ';
  END;

  IF v_request IS NOT NULL THEN
    SELECT * INTO v_row FROM public.hnm_ingredient_requisitions WHERE client_request_id = v_request;
    IF FOUND THEN
      RETURN to_jsonb(v_row) || jsonb_build_object('replayed', true);
    END IF;
  END IF;

  IF NULLIF(p_payload->>'usage_date', '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu ngày sử dụng nguyên vật liệu';
  END IF;
  IF NULLIF(btrim(COALESCE(p_payload->>'dept_code', '')), '') IS NULL
     OR NULLIF(btrim(COALESCE(p_payload->>'dept_name', '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu thông tin tổ / bộ phận đặt hàng';
  END IF;
  IF NULLIF(btrim(COALESCE(p_payload->>'requester_name', '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu họ tên người lập phiếu';
  END IF;
  IF jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Phiếu đặt hàng phải có ít nhất 1 dòng nguyên liệu';
  END IF;
  IF jsonb_array_length(v_items) > 300 THEN
    RAISE EXCEPTION 'Phiếu đặt hàng vượt 300 dòng, vui lòng tách phiếu';
  END IF;

  INSERT INTO public.hnm_ingredient_requisitions (
    usage_date, delivery_time, meal_session, dept_code, dept_name, requester_name,
    menu_summary, items, total_items_count, status, fulfillment_status, general_notes, client_request_id
  )
  VALUES (
    (p_payload->>'usage_date')::date,
    COALESCE(NULLIF(btrim(COALESCE(p_payload->>'delivery_time', '')), ''), '05:30'),
    COALESCE(NULLIF(btrim(COALESCE(p_payload->>'meal_session', '')), ''), 'ALL_DAY'),
    btrim(p_payload->>'dept_code'),
    btrim(p_payload->>'dept_name'),
    btrim(p_payload->>'requester_name'),
    COALESCE(p_payload->'menu_summary', '[]'::jsonb),
    v_items,
    jsonb_array_length(v_items),
    'SUBMITTED',
    'SUBMITTED',
    COALESCE(p_payload->>'general_notes', ''),
    v_request
  )
  RETURNING * INTO v_row;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    COALESCE(v_actor, v_row.requester_name),
    'CREATE_INGREDIENT_REQUISITION',
    v_row.requisition_code,
    jsonb_build_object(
      'requisition_id', v_row.id,
      'dept_code', v_row.dept_code,
      'usage_date', v_row.usage_date,
      'total_items_count', v_row.total_items_count,
      'declared_requester', v_row.requester_name
    ),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  RETURN to_jsonb(v_row);
END;
$function$;

-- Cập nhật phiếu NVL qua trạm: trạng thái theo luồng, chỉ Kế toán Kho / Tổ Quản lý được đổi trạng thái & danh sách hàng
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
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_before  public.hnm_ingredient_requisitions%ROWTYPE;
  v_updated public.hnm_ingredient_requisitions%ROWTYPE;
  v_is_controller boolean;
  v_new_status text := NULLIF(upper(btrim(COALESCE(p_status, ''))), '');
  v_old_status text;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_is_controller := v_station.station_code IN ('KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA')
                     OR v_station.allowed_module = 'LEFTOVER_APPROVAL'
                     OR public.fn_kiosk_is_master();

  IF COALESCE(v_station.allowed_module, '') NOT IN ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền cập nhật phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  IF (p_items IS NOT NULL OR p_total_items_count IS NOT NULL OR v_new_status IS NOT NULL
      OR p_warehouse_checker IS NOT NULL OR p_purchasing_approver IS NOT NULL) AND NOT v_is_controller THEN
    RAISE EXCEPTION 'Chỉ Kế toán Kho hoặc Tổ Quản lý mới được chỉnh sửa danh sách hàng / trạng thái phiếu';
  END IF;

  SELECT * INTO v_before FROM public.hnm_ingredient_requisitions WHERE id = p_requisition_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu đặt hàng %', p_requisition_id;
  END IF;
  v_old_status := upper(COALESCE(v_before.status, 'SUBMITTED'));

  IF v_new_status IS NOT NULL AND v_new_status <> v_old_status THEN
    IF v_new_status = 'RECEIVED_BY_DEPT' THEN
      RAISE EXCEPTION 'Trạng thái "Tổ đã nhận" chỉ được ghi qua bước Tổ xác nhận nhận hàng';
    END IF;
    IF v_old_status IN ('RECEIVED_BY_DEPT', 'CANCELLED', 'REJECTED') THEN
      RAISE EXCEPTION 'Phiếu đã ở trạng thái kết thúc (%), không được đổi trạng thái', v_old_status;
    END IF;
    IF v_new_status NOT IN ('DRAFT', 'SUBMITTED', 'CHECKED', 'APPROVED', 'REJECTED', 'CANCELLED', 'ALLOCATED', 'ISSUED') THEN
      RAISE EXCEPTION 'Trạng thái phiếu không hợp lệ: %', v_new_status;
    END IF;
  END IF;

  IF p_items IS NOT NULL AND (jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0) THEN
    RAISE EXCEPTION 'Danh sách mặt hàng phải là mảng có ít nhất 1 dòng';
  END IF;
  IF p_items IS NOT NULL AND v_old_status IN ('ISSUED', 'RECEIVED_BY_DEPT') THEN
    RAISE EXCEPTION 'Phiếu đã xuất kho, không được sửa danh sách hàng';
  END IF;

  UPDATE public.hnm_ingredient_requisitions
  SET drive_personal_synced = COALESCE(p_drive_personal_synced, drive_personal_synced),
      drive_company_synced  = COALESCE(p_drive_company_synced, drive_company_synced),
      items                 = COALESCE(p_items, items),
      total_items_count     = CASE WHEN p_items IS NOT NULL THEN jsonb_array_length(p_items)
                                   ELSE COALESCE(p_total_items_count, total_items_count) END,
      status                = COALESCE(v_new_status, status),
      warehouse_checker     = COALESCE(NULLIF(btrim(COALESCE(p_warehouse_checker, '')), ''), warehouse_checker),
      purchasing_approver   = COALESCE(NULLIF(btrim(COALESCE(p_purchasing_approver, '')), ''), purchasing_approver),
      updated_at            = now()
  WHERE id = p_requisition_id
  RETURNING * INTO v_updated;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    COALESCE(public.fn_kiosk_current_actor(), 'Nhân viên ca'),
    'UPDATE_INGREDIENT_REQUISITION',
    v_updated.requisition_code,
    jsonb_build_object(
      'requisition_id', v_updated.id,
      'old_status', v_before.status,
      'new_status', v_updated.status,
      'items_changed', p_items IS NOT NULL,
      'old_items_count', v_before.total_items_count,
      'new_items_count', v_updated.total_items_count
    ),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  RETURN jsonb_build_object('success', true, 'data', to_jsonb(v_updated));
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_mark_requisition_drive_sync(
  p_station_code text,
  p_session_token text,
  p_requisition_id uuid,
  p_drive_personal_synced boolean,
  p_drive_company_synced boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  IF COALESCE(v_station.allowed_module, '') NOT IN ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền cập nhật phiếu đặt hàng NVL', v_station.station_code;
  END IF;

  UPDATE public.hnm_ingredient_requisitions
  SET drive_personal_synced = COALESCE(p_drive_personal_synced, drive_personal_synced),
      drive_company_synced = COALESCE(p_drive_company_synced, drive_company_synced),
      updated_at = now()
  WHERE id = p_requisition_id;

  RETURN FOUND;
END;
$function$;

-- 3. Nhập kho: một hàm lõi dùng chung cho màn hình quản trị và trạm Thủ kho
CREATE OR REPLACE FUNCTION public.fn_internal_receive_hnm_batch(
  p_idempotency_key uuid,
  p_ingredient_id text,
  p_batch_code text,
  p_quantity numeric,
  p_expiry_date date,
  p_unit_cost numeric,
  p_received_at timestamptz,
  p_created_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_code text := NULLIF(btrim(COALESCE(p_batch_code, '')), '');
  v_ing  public.hnm_ingredients%ROWTYPE;
  v_prev_receipt uuid;
  v_prev_item public.hnm_stock_receipt_items%ROWTYPE;
  v_receipt_id uuid;
  v_batch_id uuid;
  v_received timestamptz := COALESCE(p_received_at, now());
BEGIN
  IF p_idempotency_key IS NULL OR NULLIF(btrim(COALESCE(p_ingredient_id, '')), '') IS NULL
     OR p_quantity IS NULL OR p_quantity <= 0 OR p_quantity >= 1000000000
     OR p_expiry_date IS NULL OR p_unit_cost IS NULL OR p_unit_cost < 0 OR p_unit_cost >= 1000000000000
     OR length(COALESCE(v_code, '')) > 50 THEN
    RAISE EXCEPTION 'Thông tin nhập kho không hợp lệ (cần mã NVL, số lượng > 0, hạn dùng, đơn giá ≥ 0)';
  END IF;

  PERFORM pg_advisory_xact_lock(74, hashtext(p_idempotency_key::text));

  SELECT id INTO v_prev_receipt FROM public.hnm_stock_receipts WHERE idempotency_key = p_idempotency_key LIMIT 1;
  IF v_prev_receipt IS NOT NULL THEN
    SELECT * INTO v_prev_item FROM public.hnm_stock_receipt_items WHERE receipt_id = v_prev_receipt LIMIT 1;
    IF v_prev_item.ingredient_id IS DISTINCT FROM p_ingredient_id
       OR v_prev_item.quantity IS DISTINCT FROM p_quantity
       OR v_prev_item.expiry_date IS DISTINCT FROM p_expiry_date
       OR v_prev_item.unit_price IS DISTINCT FROM p_unit_cost THEN
      RAISE EXCEPTION 'Khóa chống trùng đã được dùng cho một lần nhập khác';
    END IF;
    RETURN jsonb_build_object('success', true, 'replayed', true, 'receipt_id', v_prev_receipt);
  END IF;

  IF p_expiry_date < (timezone('Asia/Ho_Chi_Minh', now()))::date THEN
    RAISE EXCEPTION 'Không thể nhập lô đã hết hạn sử dụng (%)', to_char(p_expiry_date, 'DD/MM/YYYY');
  END IF;

  SELECT * INTO v_ing FROM public.hnm_ingredients WHERE ingredient_id = p_ingredient_id FOR UPDATE;
  IF NOT FOUND OR COALESCE(v_ing.is_active, true) = false THEN
    RAISE EXCEPTION 'Nguyên liệu % không tồn tại hoặc đã ngừng sử dụng', p_ingredient_id;
  END IF;

  INSERT INTO public.hnm_stock_receipts (idempotency_key, receipt_code, receipt_date, total_amount)
  VALUES (
    p_idempotency_key,
    'PN-' || to_char(timezone('Asia/Ho_Chi_Minh', now()), 'YYMMDD-HH24MISS') || '-' || upper(left(p_idempotency_key::text, 4)),
    (timezone('Asia/Ho_Chi_Minh', v_received))::date,
    round(p_quantity * p_unit_cost, 2)
  )
  RETURNING id INTO v_receipt_id;

  INSERT INTO public.hnm_stock_receipt_items (receipt_id, ingredient_id, batch_code, quantity, unit_price, expiry_date)
  VALUES (v_receipt_id, p_ingredient_id, v_code, p_quantity, p_unit_cost, p_expiry_date);

  UPDATE public.hnm_ingredients
  SET stock_quantity = COALESCE(stock_quantity, 0) + p_quantity,
      standard_price = CASE WHEN p_unit_cost > 0 THEN p_unit_cost ELSE standard_price END,
      updated_at = now()
  WHERE ingredient_id = p_ingredient_id;

  INSERT INTO public.hnm_inventory_batches (
    ingredient_id, batch_code, warehouse, qty, quantity, unit, expiry_date, unit_cost,
    received_date, status, created_by
  )
  VALUES (
    p_ingredient_id,
    COALESCE(v_code, 'LOT-' || to_char(timezone('Asia/Ho_Chi_Minh', now()), 'YYMMDD') || '-' || upper(left(p_idempotency_key::text, 6))),
    COALESCE(NULLIF(btrim(v_ing.storage_type), ''), 'KHO_CHINH'),
    p_quantity, p_quantity, v_ing.unit, p_expiry_date, p_unit_cost,
    (timezone('Asia/Ho_Chi_Minh', v_received))::date, 'ACTIVE', p_created_by
  )
  RETURNING id INTO v_batch_id;

  RETURN jsonb_build_object('success', true, 'replayed', false, 'receipt_id', v_receipt_id, 'batch_id', v_batch_id);
END;
$function$;
REVOKE ALL ON FUNCTION public.fn_internal_receive_hnm_batch(uuid, text, text, numeric, date, numeric, timestamptz, uuid)
  FROM PUBLIC, anon, authenticated;

-- Màn hình quản trị (đã đăng nhập): giữ nguyên chữ ký đang chạy trên production, bổ sung kiểm vai & chống trùng thật
CREATE OR REPLACE FUNCTION public.fn_receive_ingredient_batch_v2(
  p_idempotency_key uuid,
  p_ingredient_id character varying,
  p_batch_code character varying,
  p_quantity numeric,
  p_expiry_date date,
  p_unit_cost numeric,
  p_received_at timestamp with time zone
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL
     OR COALESCE(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'MANAGER', 'KHO', 'WAREHOUSE', 'KETOAN', 'BEP', 'CHEF') THEN
    RAISE EXCEPTION 'Không có quyền nhập kho nguyên liệu';
  END IF;

  PERFORM public.fn_internal_receive_hnm_batch(
    p_idempotency_key, p_ingredient_id, p_batch_code, p_quantity, p_expiry_date, p_unit_cost, p_received_at, auth.uid()
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.fn_receive_ingredient_batch_v2(uuid, character varying, character varying, numeric, date, numeric, timestamptz)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_receive_ingredient_batch_v2(uuid, character varying, character varying, numeric, date, numeric, timestamptz)
  TO authenticated;

-- Trạm Thủ kho / Kế toán Kho nhập nhanh lô hàng bằng phiên PIN
CREATE OR REPLACE FUNCTION public.fn_kiosk_warehouse_receive_batch(
  p_station_code text,
  p_session_token text,
  p_idempotency_key uuid,
  p_ingredient_id text,
  p_batch_code text,
  p_quantity numeric,
  p_expiry_date date,
  p_unit_cost numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_result jsonb;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF NOT (v_station.station_code IN ('THU_KHO', 'KE_TOAN_KHO') OR v_station.allowed_module = 'WAREHOUSE_KIOSK') THEN
    RAISE EXCEPTION 'Chỉ trạm Thủ kho / Kế toán Kho mới được nhập lô hàng vào kho';
  END IF;

  v_result := public.fn_internal_receive_hnm_batch(
    p_idempotency_key, p_ingredient_id, p_batch_code, p_quantity, p_expiry_date, p_unit_cost, now(), NULL
  );

  IF NOT COALESCE((v_result->>'replayed')::boolean, false) THEN
    INSERT INTO public.hnm_station_audit_logs (
      station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
    )
    VALUES (
      v_station.station_code,
      COALESCE(public.fn_kiosk_current_actor(), 'Thủ kho'),
      'WAREHOUSE_RECEIVE_BATCH',
      p_ingredient_id,
      jsonb_build_object(
        'receipt_id', v_result->>'receipt_id',
        'batch_id', v_result->>'batch_id',
        'batch_code', p_batch_code,
        'quantity', p_quantity,
        'expiry_date', p_expiry_date,
        'unit_cost', p_unit_cost
      ),
      public.fn_kiosk_current_session_id(),
      public.fn_station_client_ip()
    );
  END IF;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_warehouse_confirm_issue(
  p_station_code text,
  p_session_token text,
  p_issue_id uuid,
  p_actor_name text DEFAULT NULL::text,
  p_note text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_issue   public.hnm_stock_issues%ROWTYPE;
  v_actor   text;
  v_extra   text := NULLIF(btrim(COALESCE(p_note, '')), '');
  v_already boolean;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := COALESCE(public.fn_kiosk_current_actor(), NULLIF(btrim(COALESCE(p_actor_name, '')), ''), 'Thủ kho');

  IF v_station.station_code IS DISTINCT FROM 'THU_KHO'
     AND v_station.allowed_module IS DISTINCT FROM 'WAREHOUSE_KIOSK' THEN
    RAISE EXCEPTION 'Chỉ trạm Thủ kho (THU_KHO) mới được xác nhận giao phiếu xuất tại Kiosk';
  END IF;

  IF p_issue_id IS NULL THEN
    RAISE EXCEPTION 'Thiếu mã phiếu xuất';
  END IF;

  SELECT * INTO v_issue FROM public.hnm_stock_issues WHERE id = p_issue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu xuất: %', p_issue_id;
  END IF;
  v_already := COALESCE(v_issue.confirmed_by_dept, false);

  IF NOT v_already THEN
    UPDATE public.hnm_stock_issues
    SET confirmed_by_dept = true,
        confirmed_at = COALESCE(confirmed_at, now()),
        notes = CONCAT_WS(' | ', NULLIF(btrim(COALESCE(notes, '')), ''),
                          CONCAT_WS(' - ', 'Xác nhận Kiosk THU_KHO', v_actor, v_extra))
    WHERE id = p_issue_id
    RETURNING * INTO v_issue;

    INSERT INTO public.hnm_station_audit_logs (
      station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
    )
    VALUES (
      v_station.station_code, v_actor, 'WAREHOUSE_CONFIRM_ISSUE', v_issue.export_code,
      jsonb_build_object('issue_id', v_issue.id, 'note', v_extra),
      public.fn_kiosk_current_session_id(), public.fn_station_client_ip()
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'already_confirmed', v_already,
    'issue_id', v_issue.id,
    'export_code', v_issue.export_code,
    'confirmed_by_dept', v_issue.confirmed_by_dept,
    'confirmed_at', v_issue.confirmed_at
  );
END;
$function$;

-- 4. Bếp bệnh lý: chuyển trạng thái y lệnh qua phiên trạm
CREATE OR REPLACE FUNCTION public.fn_kiosk_set_therapeutic_order_status(
  p_station_code text,
  p_session_token text,
  p_order_ids uuid[],
  p_target_status text,
  p_reference_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_status text := upper(btrim(COALESCE(p_target_status, '')));
  v_updated integer := 0;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF COALESCE(v_station.allowed_module, '') NOT IN ('KITCHEN_DIET', 'DELIVERY_HANDOVER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền cập nhật tiến độ suất ăn bệnh lý', v_station.station_code;
  END IF;

  IF p_order_ids IS NULL OR array_length(p_order_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Danh sách y lệnh trống';
  END IF;
  IF array_length(p_order_ids, 1) > 500 THEN
    RAISE EXCEPTION 'Mỗi lần chỉ cập nhật tối đa 500 y lệnh';
  END IF;
  IF v_status NOT IN ('PENDING', 'PREPARING', 'PACKAGED', 'DELIVERED') THEN
    RAISE EXCEPTION 'Trạng thái đích không hợp lệ: %', p_target_status;
  END IF;

  PERFORM set_config('hnm.therapeutic_status_rpc', 'on', true);
  IF v_status = 'DELIVERED' THEN
    PERFORM set_config('hnm.therapeutic_delivery_rpc', 'on', true);
  END IF;

  UPDATE public.hnm_therapeutic_orders
  SET status = v_status
  WHERE id = ANY(p_order_ids)
    AND upper(COALESCE(status, '')) NOT IN ('CANCELLED', 'CANCELED');
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    COALESCE(public.fn_kiosk_current_actor(), 'Nhân viên ca'),
    'DIET_' || v_status,
    NULLIF(btrim(COALESCE(p_reference_code, '')), ''),
    jsonb_build_object('order_count', array_length(p_order_ids, 1), 'updated', v_updated),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  RETURN jsonb_build_object('success', true, 'updated', v_updated);
END;
$function$;

-- 5. Bàn giao suất ăn tại khoa qua phiên trạm Giao nhận
CREATE OR REPLACE FUNCTION public.fn_kiosk_confirm_ward_handover(
  p_station_code text,
  p_session_token text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_actor text;
  v_dept text := btrim(COALESCE(p_payload->>'department_name', ''));
  v_session text := btrim(COALESCE(p_payload->>'meal_session', ''));
  v_date date;
  v_signature text := NULLIF(btrim(COALESCE(p_payload->>'signature_url', '')), '');
  v_order_ids text[];
  v_confirmed text;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := COALESCE(public.fn_kiosk_current_actor(), 'Tổ giao nhận');

  IF COALESCE(v_station.allowed_module, '') NOT IN ('DELIVERY_HANDOVER', 'LEFTOVER_APPROVAL') THEN
    RAISE EXCEPTION 'Trạm % không có quyền xác nhận bàn giao suất ăn tại khoa', v_station.station_code;
  END IF;

  BEGIN
    v_date := COALESCE(NULLIF(p_payload->>'handover_date', '')::date, (timezone('Asia/Ho_Chi_Minh', now()))::date);
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Ngày bàn giao không hợp lệ';
  END;

  IF v_dept = '' THEN
    RAISE EXCEPTION 'Thiếu tên khoa phòng bàn giao';
  END IF;
  IF NULLIF(btrim(COALESCE(p_payload->>'received_by', '')), '') IS NULL THEN
    RAISE EXCEPTION 'Thiếu họ tên người nhận tại khoa (C_5.BV08-BM)';
  END IF;

  SELECT COALESCE(array_agg(x), ARRAY[]::text[]) INTO v_order_ids
  FROM jsonb_array_elements_text(COALESCE(p_payload->'order_ids', '[]'::jsonb)) AS x;

  v_confirmed := public.verify_and_confirm_ward_handover(
    p_courier_code => v_actor,
    p_order_ids => v_order_ids,
    p_handover_date => v_date,
    p_department_name => v_dept,
    p_meal_session => v_session,
    p_floor_label => NULLIF(btrim(COALESCE(p_payload->>'floor_label', '')), ''),
    p_total_reported => COALESCE(NULLIF(p_payload->>'total_reported', '')::integer, 0),
    p_total_delivered => COALESCE(NULLIF(p_payload->>'total_delivered', '')::integer, 0),
    p_actual_time => NULLIF(btrim(COALESCE(p_payload->>'actual_time', '')), ''),
    p_delivery_temp => NULLIF(btrim(COALESCE(p_payload->>'delivery_temp', '')), ''),
    p_received_by => btrim(p_payload->>'received_by')
  );

  UPDATE public.hnm_handover_slips
  SET delivered_by = v_actor,
      signature_data = COALESCE(v_signature, signature_data),
      updated_at = now()
  WHERE handover_date = v_date
    AND lower(btrim(COALESCE(department_name, ''))) = lower(v_dept)
    AND (v_session IN ('', 'ALL', 'ALL_SLOTS') OR COALESCE(meal_session, '') = v_session);

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    v_actor,
    'WARD_HANDOVER',
    v_dept || ' (' || COALESCE(NULLIF(v_session, ''), 'ALL') || ')',
    jsonb_build_object(
      'handover_date', v_date,
      'portions', p_payload->'total_delivered',
      'received_by', p_payload->>'received_by',
      'actual_time', p_payload->>'actual_time',
      'temp', p_payload->>'delivery_temp',
      'signed', v_signature IS NOT NULL,
      'overdue_reason', p_payload->>'overdue_reason'
    ),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  RETURN jsonb_build_object('success', true, 'confirmed_by', COALESCE(NULLIF(v_confirmed, ''), v_actor));
END;
$function$;

-- 6. Tổng quan kho cho trạm: nâng giới hạn để không cắt cụt danh mục thật (398+ NVL)
CREATE OR REPLACE FUNCTION public.fn_kiosk_warehouse_get_overview(p_station_code text, p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_station     public.hnm_mobile_stations%ROWTYPE;
  v_issues      jsonb := '[]'::jsonb;
  v_batches     jsonb := '[]'::jsonb;
  v_ingredients jsonb := '[]'::jsonb;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.station_code IS DISTINCT FROM 'THU_KHO'
     AND v_station.allowed_module IS DISTINCT FROM 'WAREHOUSE_KIOSK'
     AND COALESCE(v_station.station_code, '') NOT IN ('APPROVE_KE_TOAN', 'APPROVE_TQL', 'DOI_SOAT_THUC_AN_THUA', 'KE_TOAN_KHO') THEN
    RAISE EXCEPTION 'Phiên trạm không được phép truy cập dữ liệu Thủ kho';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.created_at DESC), '[]'::jsonb)
  INTO v_issues
  FROM (
    SELECT id, export_code, export_date, export_type, warehouse, dept_code,
           confirmed_by_dept, confirmed_at, total_amount, notes, created_at
    FROM public.hnm_stock_issues
    ORDER BY created_at DESC
    LIMIT 200
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(b) ORDER BY b.expiry_date ASC NULLS LAST, b.id ASC), '[]'::jsonb)
  INTO v_batches
  FROM (
    SELECT id, ingredient_id, batch_code, warehouse, qty, unit, expiry_date, received_date, unit_cost
    FROM public.hnm_inventory_batches
    WHERE COALESCE(qty, 0) > 0
    ORDER BY expiry_date ASC NULLS LAST, id ASC
    LIMIT 2000
  ) b;

  SELECT COALESCE(jsonb_agg(row_to_json(i) ORDER BY i.item_name ASC NULLS LAST), '[]'::jsonb)
  INTO v_ingredients
  FROM (
    SELECT ingredient_id, item_name, unit, stock_quantity, reserved_qty, available_qty
    FROM public.hnm_ingredients
    WHERE COALESCE(is_active, true)
    ORDER BY item_name ASC NULLS LAST
    LIMIT 3000
  ) i;

  RETURN jsonb_build_object('success', true, 'issues', v_issues, 'batches', v_batches, 'ingredients', v_ingredients);
END;
$function$;

-- 7. Tổ xác nhận nhận hàng (định nghĩa production + kiểm module trạm, người nhận từ phiên, nhật ký trạm)
CREATE OR REPLACE FUNCTION public.fn_dept_confirm_receipt(p_requisition_id uuid, p_stock_issue_id uuid DEFAULT NULL::uuid, p_station_code text DEFAULT NULL::text, p_session_token text DEFAULT NULL::text, p_received_by text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_req             public.hnm_ingredient_requisitions%ROWTYPE;
  v_station         public.hnm_mobile_stations%ROWTYPE;
  v_code            text := upper(trim(COALESCE(p_station_code, '')));
  v_receiver        text := NULLIF(trim(COALESCE(p_received_by, '')), '');
  v_current_status  text;
  v_elem            jsonb;
  v_ing_code        varchar;
  v_from_stock      numeric;
  v_updated_issues  integer := 0;
  v_actor_label     text;
  v_now_vn          text := to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI');
BEGIN
  -- 1. Xác thực quyền gọi: Supabase Auth user HOẶC Kiosk PIN session_token hợp lệ
  IF auth.uid() IS NULL THEN
    IF v_code = '' OR COALESCE(trim(p_session_token), '') = '' THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Phiên làm việc hết hạn hoặc thiếu mã xác thực trạm Kiosk. Vui lòng nhập lại mã PIN.'
      );
    END IF;

    SELECT * INTO v_station
    FROM public.hnm_mobile_stations
    WHERE station_code = v_code
      AND is_active IS TRUE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Trạm Kiosk không tồn tại hoặc đang tạm khóa.'
      );
    END IF;

    BEGIN
      v_station := public.fn_verify_station_token(v_code, p_session_token);
    EXCEPTION WHEN OTHERS THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Phiên làm việc đã hết hạn. Vui lòng nhập lại mã PIN.'
      );
    END;

    -- Chỉ trạm đặt hàng NVL của tổ / Tổ Quản lý được xác nhận nhận hàng; người nhận lấy từ phiên PIN
    IF COALESCE(v_station.allowed_module, '') NOT IN ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL') THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Trạm này không có quyền xác nhận nhận hàng của tổ bếp.'
      );
    END IF;
    v_receiver := COALESCE(public.fn_kiosk_current_actor(), v_receiver);
  END IF;

  -- 2. Khóa bản ghi phiếu đặt hàng để xử lý đồng bộ
  SELECT * INTO v_req
  FROM public.hnm_ingredient_requisitions
  WHERE id = p_requisition_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Không tìm thấy phiếu đặt hàng: %s', p_requisition_id)
    );
  END IF;

  v_current_status := upper(trim(COALESCE(
    NULLIF(v_req.fulfillment_status, ''),
    NULLIF(v_req.status, ''),
    'SUBMITTED'
  )));

  -- Idempotent: nếu phiếu đã xác nhận nhận hàng trước đó thì trả về thành công luôn
  IF v_current_status = 'RECEIVED_BY_DEPT' THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_confirmed', true,
      'requisition_id', p_requisition_id,
      'requisition_code', v_req.requisition_code,
      'fulfillment_status', 'RECEIVED_BY_DEPT'
    );
  END IF;

  -- Chỉ cho phép tổ xác nhận nhận hàng khi Kho đã phân bổ (ALLOCATED) hoặc đã xuất kho (ISSUED)
  IF v_current_status NOT IN ('ALLOCATED', 'ISSUED') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format(
        'Phiếu %s đang ở trạng thái "%s", chưa được Kế toán Kho phân bổ hoặc xuất hàng.',
        COALESCE(v_req.requisition_code, p_requisition_id::text),
        v_current_status
      )
    );
  END IF;

  v_actor_label := COALESCE(
    v_receiver,
    NULLIF(trim(COALESCE(v_req.requester_name, '')), ''),
    v_req.dept_name,
    'Tổ bếp'
  );

  -- 3. Nếu phiếu đang ở ALLOCATED (chưa xuất kho trừ tồn trực tiếp), nhả reserved_qty
  IF v_current_status = 'ALLOCATED' THEN
    FOR v_elem IN
      SELECT *
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(v_req.allocated_items) = 'array' AND jsonb_array_length(v_req.allocated_items) > 0
            THEN v_req.allocated_items
          WHEN jsonb_typeof(v_req.items) = 'array'
            THEN v_req.items
          ELSE '[]'::jsonb
        END
      )
    LOOP
      v_ing_code := NULLIF(TRIM(COALESCE(
        v_elem->>'ingredient_id',
        v_elem->>'material_code',
        v_elem->>'ingredient_code',
        ''
      )), '')::varchar;

      v_from_stock := COALESCE(
        NULLIF(v_elem->>'from_stock_qty', '')::numeric,
        NULLIF(v_elem->>'issued_qty', '')::numeric,
        0
      );

      IF v_ing_code IS NOT NULL AND v_from_stock > 0 THEN
        UPDATE public.hnm_ingredients
        SET reserved_qty = GREATEST(0, COALESCE(reserved_qty, 0) - v_from_stock),
            updated_at   = now()
        WHERE ingredient_id = v_ing_code;
      END IF;
    END LOOP;
  END IF;

  -- 4. Cập nhật xác nhận nhận hàng trên hnm_stock_issues liên kết
  IF p_stock_issue_id IS NOT NULL THEN
    UPDATE public.hnm_stock_issues
    SET confirmed_by_dept = true,
        confirmed_at      = now(),
        notes             = CASE
          WHEN COALESCE(trim(notes), '') = '' THEN format('Tổ nhận đủ: %s (%s)', v_actor_label, v_now_vn)
          ELSE notes || format(' | Tổ nhận đủ: %s (%s)', v_actor_label, v_now_vn)
        END
    WHERE id = p_stock_issue_id;
    GET DIAGNOSTICS v_updated_issues = ROW_COUNT;
  ELSE
    UPDATE public.hnm_stock_issues
    SET confirmed_by_dept = true,
        confirmed_at      = now(),
        notes             = CASE
          WHEN COALESCE(trim(notes), '') = '' THEN format('Tổ nhận đủ: %s (%s)', v_actor_label, v_now_vn)
          ELSE notes || format(' | Tổ nhận đủ: %s (%s)', v_actor_label, v_now_vn)
        END
    WHERE (
      requisition_id = p_requisition_id
      OR (v_req.issue_ids IS NOT NULL AND id = ANY(v_req.issue_ids))
    )
    AND COALESCE(confirmed_by_dept, false) = false;
    GET DIAGNOSTICS v_updated_issues = ROW_COUNT;
  END IF;

  -- 5. Cập nhật trạng thái phiếu đặt hàng sang RECEIVED_BY_DEPT
  UPDATE public.hnm_ingredient_requisitions
  SET fulfillment_status = 'RECEIVED_BY_DEPT',
      status             = 'RECEIVED_BY_DEPT',
      general_notes      = CASE
        WHEN COALESCE(trim(general_notes), '') = ''
          THEN format('Tổ xác nhận nhận đủ: %s (%s)', v_actor_label, v_now_vn)
        ELSE general_notes || format(' | Tổ xác nhận nhận đủ: %s (%s)', v_actor_label, v_now_vn)
      END,
      updated_at         = now()
  WHERE id = p_requisition_id;

  -- 6. Ghi nhật ký hệ thống (audit_logs) nếu bảng tồn tại
  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    BEGIN
      INSERT INTO public.audit_logs (
        table_name,
        record_id,
        action,
        new_data,
        performed_by
      )
      VALUES (
        'hnm_ingredient_requisitions',
        p_requisition_id::text,
        'DEPT_CONFIRM_RECEIPT',
        jsonb_build_object(
          'requisition_code', v_req.requisition_code,
          'dept_code', v_req.dept_code,
          'dept_name', v_req.dept_name,
          'received_by', v_actor_label,
          'station_code', NULLIF(v_code, ''),
          'updated_stock_issues', v_updated_issues,
          'fulfillment_status', 'RECEIVED_BY_DEPT'
        ),
        auth.uid()
      );
    EXCEPTION WHEN OTHERS THEN
      -- Không chặn luồng chính nếu schema audit_logs khác cột
      NULL;
    END;
  END IF;

  IF v_code <> '' AND auth.uid() IS NULL THEN
    INSERT INTO public.hnm_station_audit_logs (
      station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
    )
    VALUES (
      v_code, v_actor_label, 'DEPT_CONFIRM_RECEIPT', v_req.requisition_code,
      jsonb_build_object('requisition_id', p_requisition_id, 'updated_stock_issues', v_updated_issues),
      public.fn_kiosk_current_session_id(), public.fn_station_client_ip()
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'requisition_id', p_requisition_id,
    'requisition_code', v_req.requisition_code,
    'received_by', v_actor_label,
    'updated_stock_issues', v_updated_issues,
    'fulfillment_status', 'RECEIVED_BY_DEPT'
  );
END;
$function$
;;

REVOKE ALL ON FUNCTION public.fn_kiosk_upsert_team_meal_order(text, text, date, text, text, integer, integer, text, text, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_lock_team_meal_orders(text, text, date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_list_team_meal_orders(text, text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_submit_requisition(text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_update_requisition_sync(text, text, uuid, boolean, boolean, jsonb, integer, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_mark_requisition_drive_sync(text, text, uuid, boolean, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_warehouse_receive_batch(text, text, uuid, text, text, numeric, date, numeric) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_warehouse_confirm_issue(text, text, uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_warehouse_get_overview(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_set_therapeutic_order_status(text, text, uuid[], text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_kiosk_confirm_ward_handover(text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_dept_confirm_receipt(uuid, uuid, text, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.fn_kiosk_upsert_team_meal_order(text, text, date, text, text, integer, integer, text, text, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_lock_team_meal_orders(text, text, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_list_team_meal_orders(text, text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_submit_requisition(text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_update_requisition_sync(text, text, uuid, boolean, boolean, jsonb, integer, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_mark_requisition_drive_sync(text, text, uuid, boolean, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_warehouse_receive_batch(text, text, uuid, text, text, numeric, date, numeric) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_warehouse_confirm_issue(text, text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_warehouse_get_overview(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_set_therapeutic_order_status(text, text, uuid[], text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_confirm_ward_handover(text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_dept_confirm_receipt(uuid, uuid, text, text, text) TO anon, authenticated;
