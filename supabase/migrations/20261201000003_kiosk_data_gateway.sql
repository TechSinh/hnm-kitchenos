-- P0 Go-live: Cổng dữ liệu Kiosk — thay thế việc trạm (anon) đọc/ghi trực tiếp bảng bằng policy USING(true).
-- Mọi truy cập đi qua fn_kiosk_gateway: xác thực phiên PIN, kiểm ma trận quyền theo module/trạm,
-- chỉ cho phép cột có thật (lấy từ catalog), ẩn cột nhạy cảm, chống ghi hàng loạt và ghi nhật ký.

CREATE TABLE IF NOT EXISTS public.hnm_kiosk_table_permissions (
  scope text NOT NULL,              -- allowed_module của trạm HOẶC station_code cụ thể
  table_name text NOT NULL,
  can_select boolean NOT NULL DEFAULT false,
  can_insert boolean NOT NULL DEFAULT false,
  can_update boolean NOT NULL DEFAULT false,
  insert_columns text[],            -- NULL = mọi cột không thuộc nhóm bảo vệ
  update_columns text[],            -- NULL = mọi cột không thuộc nhóm bảo vệ
  hidden_columns text[] NOT NULL DEFAULT '{}',
  insert_fixed jsonb NOT NULL DEFAULT '{}'::jsonb,  -- giá trị server ép khi thêm mới
  note text,
  PRIMARY KEY (scope, table_name)
);
ALTER TABLE public.hnm_kiosk_table_permissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnm_kiosk_table_permissions FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.hnm_kiosk_requests (
  client_request_id uuid PRIMARY KEY,
  station_code text NOT NULL,
  session_id uuid,
  table_name text NOT NULL,
  action text NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.hnm_kiosk_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnm_kiosk_requests FROM PUBLIC, anon, authenticated;

-- Ma trận quyền mặc định (Tổ Quản lý / trạm Kiểm soát = LEFTOVER_APPROVAL xem được toàn bộ để đối soát)
INSERT INTO public.hnm_kiosk_table_permissions
  (scope, table_name, can_select, can_insert, can_update, insert_columns, update_columns, hidden_columns, insert_fixed, note)
VALUES
  ('INGREDIENT_ORDER', 'hnm_ingredients', true, false, false, NULL, NULL, '{}', '{}', 'Danh mục NVL cho phiếu đặt hàng'),
  ('INGREDIENT_ORDER', 'hnm_ingredient_requisitions', true, false, true, NULL,
     ARRAY['drive_personal_synced', 'drive_company_synced'], '{}', '{}', 'Tổ chỉ cập nhật cờ đồng bộ Drive'),
  ('INGREDIENT_ORDER', 'hnm_stock_issues', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('INGREDIENT_ORDER', 'hnm_stock_issue_items', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('KE_TOAN_KHO', 'hnm_ingredient_requisitions', true, false, true, NULL,
     ARRAY['items', 'total_items_count', 'drive_personal_synced', 'drive_company_synced', 'warehouse_checker', 'purchasing_approver'],
     '{}', '{}', 'Kế toán Kho chuẩn hóa mã NVL trên phiếu'),
  ('KE_TOAN_KHO', 'hnm_inventory_batches', true, false, false, NULL, NULL, '{}', '{}', NULL),

  ('WAREHOUSE_KIOSK', 'hnm_ingredients', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('WAREHOUSE_KIOSK', 'hnm_inventory_batches', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('WAREHOUSE_KIOSK', 'hnm_stock_issues', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('WAREHOUSE_KIOSK', 'hnm_stock_issue_items', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('WAREHOUSE_KIOSK', 'hnm_ingredient_requisitions', true, false, false, NULL, NULL, '{}', '{}', NULL),

  ('KITCHEN_DIET', 'hnm_therapeutic_orders', true, false, false, NULL, NULL,
     ARRAY['patient_pid', 'date_of_birth', 'diagnosis', 'doctor'], '{}', 'Ẩn thông tin bệnh án không cần cho bếp'),
  ('KITCHEN_DIET', 'production_batches', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('KITCHEN_DIET', 'hnm_meal_adjustments', true, true, false,
     ARRAY['adjustment_date', 'department_name', 'meal_type', 'quantity', 'reason'], NULL, '{}', '{}', 'Cảnh báo đổi món 3 bên'),

  ('DELIVERY_HANDOVER', 'hnm_therapeutic_orders', true, false, false, NULL, NULL,
     ARRAY['patient_pid', 'date_of_birth', 'diagnosis', 'doctor'], '{}', 'Ẩn thông tin bệnh án không cần cho giao nhận'),
  ('DELIVERY_HANDOVER', 'hnm_handover_slips', true, false, false, NULL, NULL, ARRAY['device_token'], '{}', NULL),
  ('DELIVERY_HANDOVER', 'hnm_meal_adjustments', true, true, false,
     ARRAY['adjustment_date', 'department_name', 'meal_type', 'quantity', 'reason'], NULL, '{}', '{}', NULL),

  ('MEAL_SAMPLE', 'hnm_meal_samples', true, true, false,
     ARRAY['report_date', 'meal_session', 'meal_type_label', 'dish_details', 'rice_gram', 'main_dish_gram',
           'vegetable_gram', 'soup_gram', 'total_gram', 'evidence_url', 'extra_evidence_urls',
           'drive_personal_synced', 'drive_company_synced', 'stage_status', 'chef_name', 'chef_notes'],
     NULL, '{}', '{"stage_status": "STAGE_1_SUBMITTED"}'::jsonb, 'Bếp trưởng lập Chặng 1; Chặng 2/3 chỉ qua PIN bộ phận'),
  ('MEAL_SAMPLE_STAGE_2', 'hnm_meal_samples', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('MEAL_SAMPLE_STAGE_3', 'hnm_meal_samples', true, false, false, NULL, NULL, '{}', '{}', NULL),

  ('QA_COUNTER', 'hnm_leftover_meals', true, false, false, NULL, NULL, '{}', '{}', 'Ghi qua fn_kiosk_create_leftover_meal'),

  ('LEFTOVER_APPROVAL', 'hnm_leftover_meals', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_ingredients', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_ingredient_requisitions', true, false, true, NULL,
     ARRAY['items', 'total_items_count', 'drive_personal_synced', 'drive_company_synced', 'warehouse_checker', 'purchasing_approver'],
     '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_stock_issues', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_stock_issue_items', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_inventory_batches', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_therapeutic_orders', true, false, false, NULL, NULL,
     ARRAY['patient_pid', 'date_of_birth', 'diagnosis', 'doctor'], '{}', NULL),
  ('LEFTOVER_APPROVAL', 'production_batches', true, false, false, NULL, NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_handover_slips', true, false, false, NULL, NULL, ARRAY['device_token'], '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_meal_adjustments', true, true, false,
     ARRAY['adjustment_date', 'department_name', 'meal_type', 'quantity', 'reason'], NULL, '{}', '{}', NULL),
  ('LEFTOVER_APPROVAL', 'hnm_meal_samples', true, false, false, NULL, NULL, '{}', '{}', NULL)
ON CONFLICT (scope, table_name) DO UPDATE SET
  can_select = EXCLUDED.can_select,
  can_insert = EXCLUDED.can_insert,
  can_update = EXCLUDED.can_update,
  insert_columns = EXCLUDED.insert_columns,
  update_columns = EXCLUDED.update_columns,
  hidden_columns = EXCLUDED.hidden_columns,
  insert_fixed = EXCLUDED.insert_fixed,
  note = EXCLUDED.note;

-- Dựng 1 điều kiện lọc an toàn: tên cột phải có thật, giá trị luôn được trích dẫn và ép đúng kiểu cột
CREATE OR REPLACE FUNCTION public.fn_kiosk_gateway_condition(p_table regclass, p_filter jsonb, p_alias text)
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_col  text := p_filter->>'col';
  v_op   text := lower(COALESCE(p_filter->>'op', ''));
  v_val  jsonb := p_filter->'val';
  v_type text;
  v_ref  text;
  v_arr  text[];
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO v_type
  FROM pg_attribute a
  WHERE a.attrelid = p_table AND a.attname = v_col AND a.attnum > 0 AND NOT a.attisdropped;
  IF v_type IS NULL THEN
    RAISE EXCEPTION 'Cột lọc không hợp lệ: %', v_col;
  END IF;
  v_ref := format('%I.%I', p_alias, v_col);

  IF v_op = 'is' THEN
    RETURN CASE lower(COALESCE(v_val #>> '{}', 'null'))
      WHEN 'null' THEN v_ref || ' IS NULL'
      WHEN 'not_null' THEN v_ref || ' IS NOT NULL'
      WHEN 'true' THEN v_ref || ' IS TRUE'
      WHEN 'false' THEN v_ref || ' IS FALSE'
      ELSE NULL END;
  ELSIF v_op = 'in' THEN
    IF jsonb_typeof(v_val) <> 'array' THEN
      RAISE EXCEPTION 'Giá trị lọc "in" phải là mảng';
    END IF;
    IF jsonb_array_length(v_val) > 1000 THEN
      RAISE EXCEPTION 'Bộ lọc "in" tối đa 1000 giá trị';
    END IF;
    SELECT COALESCE(array_agg(x), ARRAY[]::text[]) INTO v_arr FROM jsonb_array_elements_text(v_val) AS x;
    RETURN format('%s = ANY(%L::text[]::%s[])', v_ref, v_arr, v_type);
  ELSIF v_op IN ('ilike', 'like') THEN
    RETURN format('%s::text %s %L', v_ref, upper(v_op), v_val #>> '{}');
  ELSIF v_op IN ('eq', 'neq', 'gt', 'gte', 'lt', 'lte') THEN
    IF v_val IS NULL OR jsonb_typeof(v_val) = 'null' THEN
      RAISE EXCEPTION 'Giá trị lọc "%" không được rỗng (dùng "is")', v_op;
    END IF;
    RETURN format('%s %s %L::%s', v_ref,
      CASE v_op WHEN 'eq' THEN '=' WHEN 'neq' THEN '<>' WHEN 'gt' THEN '>' WHEN 'gte' THEN '>='
                WHEN 'lt' THEN '<' ELSE '<=' END,
      v_val #>> '{}', v_type);
  END IF;
  RAISE EXCEPTION 'Toán tử lọc không được hỗ trợ: %', v_op;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_gateway_where(p_table regclass, p_request jsonb, p_alias text)
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_parts text[] := ARRAY[]::text[];
  v_or_parts text[];
  v_filter jsonb;
  v_group jsonb;
  v_cond text;
BEGIN
  FOR v_filter IN SELECT * FROM jsonb_array_elements(COALESCE(p_request->'filters', '[]'::jsonb)) LOOP
    v_cond := public.fn_kiosk_gateway_condition(p_table, v_filter, p_alias);
    IF v_cond IS NULL THEN RAISE EXCEPTION 'Bộ lọc không hợp lệ'; END IF;
    v_parts := v_parts || v_cond;
  END LOOP;

  FOR v_group IN SELECT * FROM jsonb_array_elements(COALESCE(p_request->'or', '[]'::jsonb)) LOOP
    v_or_parts := ARRAY[]::text[];
    FOR v_filter IN SELECT * FROM jsonb_array_elements(v_group) LOOP
      v_cond := public.fn_kiosk_gateway_condition(p_table, v_filter, p_alias);
      IF v_cond IS NULL THEN RAISE EXCEPTION 'Bộ lọc không hợp lệ'; END IF;
      v_or_parts := v_or_parts || v_cond;
    END LOOP;
    IF array_length(v_or_parts, 1) > 0 THEN
      v_parts := v_parts || ('(' || array_to_string(v_or_parts, ' OR ') || ')');
    END IF;
  END LOOP;

  IF array_length(v_parts, 1) IS NULL THEN
    RETURN 'true';
  END IF;
  RETURN array_to_string(v_parts, ' AND ');
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_gateway(p_station_code text, p_session_token text, p_request jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  c_protected CONSTANT text[] := ARRAY['id', 'created_at', 'created_by', 'updated_at'];
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_table   text := lower(btrim(COALESCE(p_request->>'table', '')));
  v_action  text := lower(btrim(COALESCE(p_request->>'action', 'select')));
  v_rel     regclass;
  v_can_select boolean := false;
  v_can_insert boolean := false;
  v_can_update boolean := false;
  v_insert_all boolean := false;
  v_update_all boolean := false;
  v_insert_cols text[] := ARRAY[]::text[];
  v_update_cols text[] := ARRAY[]::text[];
  v_hidden text[] := ARRAY[]::text[];
  v_fixed jsonb := '{}'::jsonb;
  v_perm record;
  v_where text;
  v_select_list text;
  v_order text := '';
  v_limit integer;
  v_col text;
  v_ord jsonb;
  v_rows jsonb;
  v_values jsonb;
  v_row jsonb;
  v_keys text[];
  v_count integer;
  v_request_id uuid;
  v_previous jsonb;
  v_response jsonb;
  v_sql text;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_table !~ '^[a-z_][a-z0-9_]{0,62}$' THEN
    RAISE EXCEPTION 'Tên bảng không hợp lệ';
  END IF;
  v_rel := to_regclass('public.' || quote_ident(v_table));
  IF v_rel IS NULL THEN
    RAISE EXCEPTION 'Bảng % không tồn tại', v_table;
  END IF;

  FOR v_perm IN
    SELECT * FROM public.hnm_kiosk_table_permissions
    WHERE table_name = v_table AND scope IN (v_station.allowed_module, v_station.station_code)
  LOOP
    v_can_select := v_can_select OR v_perm.can_select;
    IF v_perm.can_insert THEN
      v_can_insert := true;
      IF v_perm.insert_columns IS NULL THEN v_insert_all := true; ELSE v_insert_cols := v_insert_cols || v_perm.insert_columns; END IF;
      v_fixed := v_fixed || COALESCE(v_perm.insert_fixed, '{}'::jsonb);
    END IF;
    IF v_perm.can_update THEN
      v_can_update := true;
      IF v_perm.update_columns IS NULL THEN v_update_all := true; ELSE v_update_cols := v_update_cols || v_perm.update_columns; END IF;
    END IF;
    v_hidden := v_hidden || COALESCE(v_perm.hidden_columns, '{}');
  END LOOP;

  -- ===== Đọc dữ liệu =====
  IF v_action = 'select' THEN
    IF NOT v_can_select THEN
      RAISE EXCEPTION 'Trạm % không có quyền xem dữ liệu %', v_station.station_code, v_table;
    END IF;

    v_select_list := btrim(COALESCE(p_request->>'columns', '*'));
    IF v_select_list = '' OR v_select_list = '*' THEN
      v_select_list := 't.*';
    ELSE
      SELECT string_agg(format('t.%I', c), ', ') INTO v_select_list
      FROM (
        SELECT btrim(x) AS c FROM unnest(string_to_array(v_select_list, ',')) AS x
      ) cols
      WHERE c <> '';
      FOR v_col IN SELECT btrim(x) FROM unnest(string_to_array(p_request->>'columns', ',')) AS x WHERE btrim(x) <> '' LOOP
        IF NOT EXISTS (
          SELECT 1 FROM pg_attribute a WHERE a.attrelid = v_rel AND a.attname = v_col AND a.attnum > 0 AND NOT a.attisdropped
        ) THEN
          RAISE EXCEPTION 'Cột % không tồn tại trong %', v_col, v_table;
        END IF;
      END LOOP;
    END IF;

    v_where := public.fn_kiosk_gateway_where(v_rel, p_request, 't');

    FOR v_ord IN SELECT * FROM jsonb_array_elements(COALESCE(p_request->'order', '[]'::jsonb)) LOOP
      v_col := v_ord->>'col';
      IF NOT EXISTS (
        SELECT 1 FROM pg_attribute a WHERE a.attrelid = v_rel AND a.attname = v_col AND a.attnum > 0 AND NOT a.attisdropped
      ) THEN
        RAISE EXCEPTION 'Cột sắp xếp không hợp lệ: %', v_col;
      END IF;
      v_order := v_order || CASE WHEN v_order = '' THEN '' ELSE ', ' END
        || format('t.%I %s %s', v_col,
                  CASE WHEN COALESCE((v_ord->>'asc')::boolean, true) THEN 'ASC' ELSE 'DESC' END,
                  CASE WHEN v_ord ? 'nulls_first'
                       THEN CASE WHEN (v_ord->>'nulls_first')::boolean THEN 'NULLS FIRST' ELSE 'NULLS LAST' END
                       ELSE '' END);
    END LOOP;

    v_limit := LEAST(GREATEST(COALESCE(NULLIF(p_request->>'limit', '')::integer, 1000), 1), 3000);

    v_sql := format(
      'SELECT COALESCE(jsonb_agg(to_jsonb(q) - %L::text[] - ''__ord'' ORDER BY q.__ord), ''[]''::jsonb)
       FROM (SELECT %s, row_number() OVER (%s) AS __ord FROM public.%I AS t WHERE %s %s LIMIT %s) q',
      v_hidden,
      v_select_list,
      CASE WHEN v_order = '' THEN '' ELSE 'ORDER BY ' || v_order END,
      v_table,
      v_where,
      CASE WHEN v_order = '' THEN '' ELSE 'ORDER BY ' || v_order END,
      v_limit
    );
    EXECUTE v_sql INTO v_rows;
    RETURN jsonb_build_object('success', true, 'data', v_rows);
  END IF;

  IF v_action NOT IN ('insert', 'update') THEN
    RAISE EXCEPTION 'Thao tác % không được hỗ trợ qua trạm', v_action;
  END IF;

  -- ===== Chống trùng cho thao tác ghi =====
  BEGIN
    v_request_id := NULLIF(p_request->>'client_request_id', '')::uuid;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Mã chống trùng không hợp lệ';
  END;
  IF v_request_id IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(75, hashtext(v_request_id::text));
    SELECT response INTO v_previous FROM public.hnm_kiosk_requests
    WHERE client_request_id = v_request_id AND station_code = v_station.station_code AND table_name = v_table;
    IF FOUND THEN
      RETURN v_previous || jsonb_build_object('replayed', true);
    END IF;
  END IF;

  v_values := p_request->'values';

  -- ===== Thêm mới =====
  IF v_action = 'insert' THEN
    IF NOT v_can_insert THEN
      RAISE EXCEPTION 'Trạm % không có quyền thêm dữ liệu vào %', v_station.station_code, v_table;
    END IF;
    IF jsonb_typeof(v_values) = 'object' THEN
      v_values := jsonb_build_array(v_values);
    END IF;
    IF jsonb_typeof(v_values) <> 'array' OR jsonb_array_length(v_values) = 0 THEN
      RAISE EXCEPTION 'Thiếu dữ liệu cần thêm';
    END IF;
    IF jsonb_array_length(v_values) > 200 THEN
      RAISE EXCEPTION 'Mỗi lần chỉ thêm tối đa 200 dòng';
    END IF;

    SELECT jsonb_agg(e || v_fixed) INTO v_values FROM jsonb_array_elements(v_values) AS e;
    SELECT array_agg(DISTINCT k) INTO v_keys FROM jsonb_array_elements(v_values) AS e, jsonb_object_keys(e) AS k;

    FOREACH v_col IN ARRAY v_keys LOOP
      IF v_col = ANY(c_protected) OR (NOT v_insert_all AND NOT (v_col = ANY(v_insert_cols))) THEN
        RAISE EXCEPTION 'Trạm không được ghi cột % của %', v_col, v_table;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_attribute a WHERE a.attrelid = v_rel AND a.attname = v_col AND a.attnum > 0 AND NOT a.attisdropped
      ) THEN
        RAISE EXCEPTION 'Cột % không tồn tại trong %', v_col, v_table;
      END IF;
    END LOOP;

    SELECT string_agg(format('%I', k), ', ') INTO v_select_list FROM unnest(v_keys) AS k;
    v_sql := format(
      'WITH ins AS (INSERT INTO public.%I (%s) SELECT %s FROM jsonb_populate_recordset(NULL::public.%I, $1) RETURNING *)
       SELECT COALESCE(jsonb_agg(to_jsonb(ins) - %L::text[]), ''[]''::jsonb), count(*) FROM ins',
      v_table, v_select_list, v_select_list, v_table, v_hidden
    );
    EXECUTE v_sql INTO v_rows, v_count USING v_values;

  -- ===== Cập nhật =====
  ELSE
    IF NOT v_can_update THEN
      RAISE EXCEPTION 'Trạm % không có quyền cập nhật %', v_station.station_code, v_table;
    END IF;
    IF jsonb_typeof(v_values) <> 'object' OR v_values = '{}'::jsonb THEN
      RAISE EXCEPTION 'Thiếu dữ liệu cần cập nhật';
    END IF;
    IF jsonb_array_length(COALESCE(p_request->'filters', '[]'::jsonb)) = 0 THEN
      RAISE EXCEPTION 'Cập nhật qua trạm bắt buộc có điều kiện lọc';
    END IF;

    SELECT array_agg(k) INTO v_keys FROM jsonb_object_keys(v_values) AS k;
    FOREACH v_col IN ARRAY v_keys LOOP
      IF v_col = ANY(c_protected) OR (NOT v_update_all AND NOT (v_col = ANY(v_update_cols))) THEN
        RAISE EXCEPTION 'Trạm không được sửa cột % của %', v_col, v_table;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_attribute a WHERE a.attrelid = v_rel AND a.attname = v_col AND a.attnum > 0 AND NOT a.attisdropped
      ) THEN
        RAISE EXCEPTION 'Cột % không tồn tại trong %', v_col, v_table;
      END IF;
    END LOOP;

    v_where := public.fn_kiosk_gateway_where(v_rel, p_request, 't');
    EXECUTE format('SELECT count(*) FROM public.%I AS t WHERE %s', v_table, v_where) INTO v_count;
    IF v_count > 50 THEN
      RAISE EXCEPTION 'Điều kiện cập nhật khớp % dòng (tối đa 50). Thu hẹp điều kiện lọc.', v_count;
    END IF;

    SELECT string_agg(format('%I = r.%I', k, k), ', ') INTO v_select_list FROM unnest(v_keys) AS k;
    v_sql := format(
      'WITH upd AS (UPDATE public.%I AS t SET %s FROM jsonb_populate_record(NULL::public.%I, $1) AS r WHERE %s RETURNING t.*)
       SELECT COALESCE(jsonb_agg(to_jsonb(upd) - %L::text[]), ''[]''::jsonb), count(*) FROM upd',
      v_table, v_select_list, v_table, v_where, v_hidden
    );
    EXECUTE v_sql INTO v_rows, v_count USING v_values;
  END IF;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    COALESCE(public.fn_kiosk_current_actor(), 'Nhân viên ca'),
    'KIOSK_' || upper(v_action),
    v_table,
    jsonb_build_object(
      'table', v_table,
      'rows', v_count,
      'columns', to_jsonb(v_keys),
      'filters', p_request->'filters',
      'row_ids', (SELECT jsonb_agg(x->'id') FROM (SELECT jsonb_array_elements(v_rows) AS x LIMIT 50) s)
    ),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  v_response := jsonb_build_object('success', true, 'data', v_rows);
  IF v_request_id IS NOT NULL THEN
    INSERT INTO public.hnm_kiosk_requests (client_request_id, station_code, session_id, table_name, action, response)
    VALUES (v_request_id, v_station.station_code, public.fn_kiosk_current_session_id(), v_table, v_action, v_response);
  END IF;

  RETURN v_response;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_kiosk_gateway_condition(regclass, jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_kiosk_gateway_where(regclass, jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_kiosk_gateway(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_gateway(text, text, jsonb) TO anon, authenticated;
