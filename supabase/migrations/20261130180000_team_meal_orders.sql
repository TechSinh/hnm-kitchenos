-- 1. Bảng báo cơm hằng ngày của các tổ trưởng (Bữa trưa & Bữa tối ngày hôm sau)
CREATE TABLE IF NOT EXISTS public.hnm_team_meal_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_date date NOT NULL,
  team_code text NOT NULL,
  team_name text NOT NULL,
  meal_session text NOT NULL CHECK (meal_session IN ('LUNCH', 'DINNER')),
  portion_count integer NOT NULL DEFAULT 0 CHECK (portion_count >= 0),
  notes text,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'LOCKED')),
  submitted_by text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  locked_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_hnm_team_meal_orders_date_team_session UNIQUE (target_date, team_code, meal_session)
);

CREATE INDEX IF NOT EXISTS idx_hnm_team_meal_orders_target_date
  ON public.hnm_team_meal_orders (target_date, team_code);

ALTER TABLE public.hnm_team_meal_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read team_meal_orders" ON public.hnm_team_meal_orders;
CREATE POLICY "Allow authenticated read team_meal_orders"
  ON public.hnm_team_meal_orders
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. RPC: Tổ trưởng nộp / cập nhật báo cơm (Tự khóa chỉnh sửa sau 16:00 ngày hôm trước theo giờ VN)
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
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_now_vn timestamp := timezone('Asia/Ho_Chi_Minh', now());
  v_cutoff_vn timestamp := ((p_target_date - INTERVAL '1 day')::date + TIME '16:00:00');
  v_is_locked boolean := false;
  v_clean_team_code text := upper(trim(COALESCE(p_team_code, '')));
  v_clean_team_name text := trim(COALESCE(p_team_name, ''));
  v_clean_actor text := COALESCE(NULLIF(trim(p_actor_name), ''), 'Tổ trưởng');
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  IF v_station.allowed_module NOT IN ('TEAM_MEAL_ORDER', 'LEFTOVER_APPROVAL') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Trạm không có quyền thao tác báo cơm tổ trưởng');
  END IF;

  IF p_target_date IS NULL OR v_clean_team_code = '' OR v_clean_team_name = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Thiếu ngày ăn hoặc thông tin tổ báo cơm');
  END IF;

  IF COALESCE(p_lunch_count, 0) < 0 OR COALESCE(p_dinner_count, 0) < 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số suất ăn không được âm');
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.hnm_team_meal_orders
    WHERE target_date = p_target_date
      AND team_code = v_clean_team_code
      AND status = 'LOCKED'
  ) INTO v_is_locked;

  IF (v_now_vn > v_cutoff_vn OR v_is_locked) AND NOT COALESCE(p_supervisor_override, false) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Đã quá 16:00 chốt sổ báo cơm ngày ' || to_char(p_target_date, 'DD/MM/YYYY') || '. Cần Quản lý/Kế toán mở điều chỉnh phát sinh.'
    );
  END IF;

  -- Upsert Bữa trưa (LUNCH)
  INSERT INTO public.hnm_team_meal_orders (
    target_date, team_code, team_name, meal_session, portion_count, notes, status, submitted_by, submitted_at, updated_at
  )
  VALUES (
    p_target_date, v_clean_team_code, v_clean_team_name, 'LUNCH', COALESCE(p_lunch_count, 0),
    NULLIF(trim(COALESCE(p_notes, '')), ''), CASE WHEN v_is_locked THEN 'LOCKED' ELSE 'OPEN' END,
    v_clean_actor, now(), now()
  )
  ON CONFLICT (target_date, team_code, meal_session) DO UPDATE
  SET team_name = EXCLUDED.team_name,
      portion_count = EXCLUDED.portion_count,
      notes = EXCLUDED.notes,
      submitted_by = EXCLUDED.submitted_by,
      submitted_at = now(),
      updated_at = now();

  -- Upsert Bữa tối (DINNER)
  INSERT INTO public.hnm_team_meal_orders (
    target_date, team_code, team_name, meal_session, portion_count, notes, status, submitted_by, submitted_at, updated_at
  )
  VALUES (
    p_target_date, v_clean_team_code, v_clean_team_name, 'DINNER', COALESCE(p_dinner_count, 0),
    NULLIF(trim(COALESCE(p_notes, '')), ''), CASE WHEN v_is_locked THEN 'LOCKED' ELSE 'OPEN' END,
    v_clean_actor, now(), now()
  )
  ON CONFLICT (target_date, team_code, meal_session) DO UPDATE
  SET team_name = EXCLUDED.team_name,
      portion_count = EXCLUDED.portion_count,
      notes = EXCLUDED.notes,
      submitted_by = EXCLUDED.submitted_by,
      submitted_at = now(),
      updated_at = now();

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, device_info
  )
  VALUES (
    v_station.station_code,
    v_clean_actor,
    CASE WHEN COALESCE(p_supervisor_override, false) THEN 'TEAM_MEAL_ORDER_OVERRIDE' ELSE 'TEAM_MEAL_ORDER_SUBMIT' END,
    to_char(p_target_date, 'YYYY-MM-DD') || ':' || v_clean_team_code,
    jsonb_build_object(
      'target_date', p_target_date,
      'team_code', v_clean_team_code,
      'team_name', v_clean_team_name,
      'lunch_count', COALESCE(p_lunch_count, 0),
      'dinner_count', COALESCE(p_dinner_count, 0),
      'notes', p_notes
    ),
    p_device_info
  );

  RETURN jsonb_build_object(
    'success', true,
    'target_date', p_target_date,
    'team_code', v_clean_team_code,
    'lunch_count', COALESCE(p_lunch_count, 0),
    'dinner_count', COALESCE(p_dinner_count, 0),
    'recorded_at', now()
  );
END;
$function$;

-- 3. RPC: Lấy danh sách & tổng hợp số suất theo ngày ăn
CREATE OR REPLACE FUNCTION public.fn_kiosk_list_team_meal_orders(
  p_station_code text,
  p_session_token text,
  p_target_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_items jsonb;
  v_lunch_total integer;
  v_dinner_total integer;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.team_name), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT
      team_code,
      MAX(team_name) AS team_name,
      COALESCE(SUM(portion_count) FILTER (WHERE meal_session = 'LUNCH'), 0)::integer AS lunch_count,
      COALESCE(SUM(portion_count) FILTER (WHERE meal_session = 'DINNER'), 0)::integer AS dinner_count,
      MAX(notes) AS notes,
      MAX(status) AS status,
      MAX(submitted_by) AS submitted_by,
      MAX(submitted_at) AS submitted_at
    FROM public.hnm_team_meal_orders
    WHERE target_date = p_target_date
    GROUP BY team_code
  ) t;

  SELECT
    COALESCE(SUM(portion_count) FILTER (WHERE meal_session = 'LUNCH'), 0)::integer,
    COALESCE(SUM(portion_count) FILTER (WHERE meal_session = 'DINNER'), 0)::integer
  INTO v_lunch_total, v_dinner_total
  FROM public.hnm_team_meal_orders
  WHERE target_date = p_target_date;

  RETURN jsonb_build_object(
    'success', true,
    'target_date', p_target_date,
    'lunch_total', v_lunch_total,
    'dinner_total', v_dinner_total,
    'grand_total', v_lunch_total + v_dinner_total,
    'items', v_items
  );
END;
$function$;

-- 4. RPC: Chốt sổ báo cơm lúc 16:00
CREATE OR REPLACE FUNCTION public.fn_kiosk_lock_team_meal_orders(
  p_station_code text,
  p_session_token text,
  p_target_date date,
  p_actor_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_updated integer;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  UPDATE public.hnm_team_meal_orders
  SET status = 'LOCKED',
      locked_at = now(),
      locked_by = COALESCE(NULLIF(trim(p_actor_name), ''), 'Quản lý'),
      updated_at = now()
  WHERE target_date = p_target_date
    AND status = 'OPEN';

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload
  )
  VALUES (
    v_station.station_code,
    COALESCE(NULLIF(trim(p_actor_name), ''), 'Quản lý'),
    'TEAM_MEAL_ORDER_LOCK',
    to_char(p_target_date, 'YYYY-MM-DD'),
    jsonb_build_object('target_date', p_target_date, 'locked_rows', v_updated)
  );

  RETURN jsonb_build_object('success', true, 'target_date', p_target_date, 'locked_rows', v_updated);
END;
$function$;