-- P0 Go-live: Phiên trạm Kiosk theo TỪNG lượt đăng nhập (không còn 1 token/trạm).
-- Khắc phục: tổ trưởng dùng chung trạm bị "đá phiên" nhau; token lưu thô trong bảng trạm;
-- khóa trạm do nhập sai bị lạm dụng (DoS); PIN master bị dò qua mọi trạm; RPC quản trị trạm không kiểm vai.
-- Định nghĩa gốc trên production đã được sao lưu trước khi thay thế (pg_get_functiondef ngày 30/11/2026).

-- 1. Bảng phiên & nhật ký đăng nhập
CREATE TABLE IF NOT EXISTS public.hnm_station_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station_code text NOT NULL,
  session_token_hash text NOT NULL UNIQUE,
  actor_name text NOT NULL,
  is_master boolean NOT NULL DEFAULT false,
  role_tag text,
  client_ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoked_reason text
);
CREATE INDEX IF NOT EXISTS idx_hnm_station_sessions_active
  ON public.hnm_station_sessions (station_code, created_at DESC) WHERE revoked_at IS NULL;
ALTER TABLE public.hnm_station_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnm_station_sessions FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.hnm_station_login_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  station_code text NOT NULL,
  client_ip text,
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hnm_station_login_attempts_ip
  ON public.hnm_station_login_attempts (client_ip, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hnm_station_login_attempts_station
  ON public.hnm_station_login_attempts (station_code, created_at DESC);
ALTER TABLE public.hnm_station_login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnm_station_login_attempts FROM PUBLIC, anon, authenticated;

ALTER TABLE public.hnm_station_audit_logs ADD COLUMN IF NOT EXISTS session_id uuid;
ALTER TABLE public.hnm_station_audit_logs ADD COLUMN IF NOT EXISTS client_ip text;

-- 2. Hàm tiện ích
CREATE OR REPLACE FUNCTION public.fn_station_client_ip()
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_headers jsonb;
  v_ip text;
BEGIN
  BEGIN
    v_headers := NULLIF(current_setting('request.headers', true), '')::jsonb;
  EXCEPTION WHEN OTHERS THEN
    v_headers := NULL;
  END;
  IF v_headers IS NULL THEN
    RETURN NULL;
  END IF;
  -- cf-connecting-ip do Cloudflare ghi đè nên khó giả mạo hơn x-forwarded-for
  v_ip := COALESCE(v_headers->>'cf-connecting-ip', v_headers->>'x-real-ip', v_headers->>'x-forwarded-for');
  RETURN left(NULLIF(btrim(split_part(COALESCE(v_ip, ''), ',', 1)), ''), 64);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_station_token_hash(p_token text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
BEGIN
  RETURN encode(extensions.digest(COALESCE(p_token, ''), 'sha256'), 'hex');
END;
$function$;

-- Ngữ cảnh phiên do fn_verify_station_token gán trong cùng giao dịch
CREATE OR REPLACE FUNCTION public.fn_kiosk_current_actor()
RETURNS text LANGUAGE sql STABLE AS $function$
  SELECT NULLIF(current_setting('hnm.kiosk_actor', true), '');
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_current_session_id()
RETURNS uuid LANGUAGE sql STABLE AS $function$
  SELECT NULLIF(current_setting('hnm.kiosk_session_id', true), '')::uuid;
$function$;

CREATE OR REPLACE FUNCTION public.fn_kiosk_is_master()
RETURNS boolean LANGUAGE sql STABLE AS $function$
  SELECT COALESCE(current_setting('hnm.kiosk_is_master', true), 'off') = 'on';
$function$;

-- 3. Đăng nhập PIN: mỗi lượt đăng nhập tạo 1 phiên riêng
CREATE OR REPLACE FUNCTION public.fn_station_login_pin(
  p_station_code text,
  p_pin text,
  p_actor_name text DEFAULT 'Nhân viên trực'::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  c_ip_fail_limit      CONSTANT integer := 8;
  c_station_fail_limit CONSTANT integer := 20;
  c_global_fail_limit  CONSTANT integer := 60;
  c_max_sessions       CONSTANT integer := 40;
  v_station    public.hnm_mobile_stations%ROWTYPE;
  v_master     public.hnm_mobile_stations%ROWTYPE;
  v_clean_pin  text := btrim(COALESCE(p_pin, ''));
  v_code       text := upper(btrim(COALESCE(p_station_code, '')));
  v_actor      text := left(btrim(regexp_replace(COALESCE(p_actor_name, ''), '\s+', ' ', 'g')), 80);
  v_ip         text := public.fn_station_client_ip();
  v_ua         text;
  v_ip_fails      integer := 0;
  v_station_fails integer := 0;
  v_global_fails  integer := 0;
  v_ok         boolean := false;
  v_is_master  boolean := false;
  v_role_tag   text := '';
  v_token      text;
  v_session_id uuid;
  v_expires    timestamptz := now() + INTERVAL '12 hours';
  v_remaining  integer;
BEGIN
  BEGIN
    v_ua := left(NULLIF(current_setting('request.headers', true), '')::jsonb->>'user-agent', 200);
  EXCEPTION WHEN OTHERS THEN
    v_ua := NULL;
  END;

  SELECT * INTO v_station
  FROM public.hnm_mobile_stations
  WHERE station_code = v_code AND is_active IS TRUE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Trạm làm việc không tồn tại hoặc đang khóa');
  END IF;

  IF v_ip IS NOT NULL THEN
    SELECT count(*) INTO v_ip_fails
    FROM public.hnm_station_login_attempts
    WHERE client_ip = v_ip AND success = false AND created_at > now() - INTERVAL '15 minutes';
    IF v_ip_fails >= c_ip_fail_limit THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Thiết bị này đã nhập sai PIN quá nhiều lần. Vui lòng chờ 15 phút hoặc báo Tổ Quản lý mở khóa.'
      );
    END IF;
  END IF;

  SELECT count(*) INTO v_station_fails
  FROM public.hnm_station_login_attempts
  WHERE station_code = v_code AND success = false AND created_at > now() - INTERVAL '15 minutes';

  IF v_station_fails >= c_station_fail_limit
     OR (v_station.locked_until IS NOT NULL AND v_station.locked_until > now()) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Trạm đang tạm khóa 15 phút do có quá nhiều lượt nhập sai PIN. Báo Tổ Quản lý kiểm tra.'
    );
  END IF;

  IF v_clean_pin !~ '^[0-9]{4,6}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Mã PIN phải gồm 4–6 chữ số');
  END IF;

  IF length(v_actor) < 2 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Vui lòng chọn hoặc nhập họ tên người trực ca');
  END IF;

  IF v_station.pin_hash IS NOT NULL AND v_station.pin_hash = extensions.crypt(v_clean_pin, v_station.pin_hash) THEN
    v_ok := true;
  ELSE
    -- Khi toàn hệ thống đang bị dò PIN hàng loạt thì tạm ngừng chấp nhận PIN master qua trạm khác
    SELECT count(*) INTO v_global_fails
    FROM public.hnm_station_login_attempts
    WHERE success = false AND created_at > now() - INTERVAL '15 minutes';

    IF v_global_fails < c_global_fail_limit THEN
      SELECT * INTO v_master FROM public.hnm_mobile_stations
      WHERE station_code = 'APPROVE_KE_TOAN' AND is_active IS TRUE;
      IF FOUND AND v_master.pin_hash IS NOT NULL
         AND v_master.pin_hash = extensions.crypt(v_clean_pin, v_master.pin_hash) THEN
        v_ok := true; v_is_master := true; v_role_tag := 'Kế toán';
      ELSE
        SELECT * INTO v_master FROM public.hnm_mobile_stations
        WHERE station_code = 'APPROVE_TQL' AND is_active IS TRUE;
        IF FOUND AND v_master.pin_hash IS NOT NULL
           AND v_master.pin_hash = extensions.crypt(v_clean_pin, v_master.pin_hash) THEN
          v_ok := true; v_is_master := true; v_role_tag := 'TQL';
        END IF;
      END IF;
    END IF;
  END IF;

  IF NOT v_ok THEN
    INSERT INTO public.hnm_station_login_attempts (station_code, client_ip, success)
    VALUES (v_code, v_ip, false);

    UPDATE public.hnm_mobile_stations
    SET failed_attempts = v_station_fails + 1,
        locked_until = CASE WHEN v_station_fails + 1 >= c_station_fail_limit
                            THEN now() + INTERVAL '15 minutes' ELSE locked_until END,
        updated_at = now()
    WHERE id = v_station.id;

    v_remaining := CASE WHEN v_ip IS NOT NULL
                        THEN GREATEST(0, c_ip_fail_limit - (v_ip_fails + 1))
                        ELSE GREATEST(0, c_station_fail_limit - (v_station_fails + 1)) END;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Mã PIN không chính xác (còn ' || v_remaining || ' lần thử trên thiết bị này)'
    );
  END IF;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  INSERT INTO public.hnm_station_sessions (
    station_code, session_token_hash, actor_name, is_master, role_tag, client_ip, user_agent, expires_at
  )
  VALUES (
    v_code, public.fn_station_token_hash(v_token), v_actor, v_is_master, NULLIF(v_role_tag, ''),
    v_ip, v_ua, v_expires
  )
  RETURNING id INTO v_session_id;

  -- Giới hạn số phiên đồng thời mỗi trạm để tránh tích tụ phiên rác
  UPDATE public.hnm_station_sessions
  SET revoked_at = now(), revoked_reason = 'SESSION_LIMIT'
  WHERE id IN (
    SELECT id FROM public.hnm_station_sessions
    WHERE station_code = v_code AND revoked_at IS NULL AND expires_at > now()
    ORDER BY created_at DESC
    OFFSET c_max_sessions
  );

  INSERT INTO public.hnm_station_login_attempts (station_code, client_ip, success)
  VALUES (v_code, v_ip, true);

  -- Không còn lưu token thô trong bảng trạm
  UPDATE public.hnm_mobile_stations
  SET failed_attempts = 0,
      locked_until = NULL,
      session_token = NULL,
      active_session_token = NULL,
      session_expires_at = GREATEST(COALESCE(session_expires_at, now()), v_expires),
      updated_at = now()
  WHERE id = v_station.id;

  -- Nhật ký đăng nhập dọn sau 30 ngày (không thuộc nhóm hồ sơ lưu trữ ≥ 12 tháng)
  DELETE FROM public.hnm_station_login_attempts WHERE created_at < now() - INTERVAL '30 days';

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, payload, device_info, session_id, client_ip
  )
  VALUES (
    v_code,
    v_actor || CASE WHEN v_is_master THEN ' (' || v_role_tag || ')' ELSE '' END,
    'LOGIN_PIN',
    jsonb_build_object('is_master_role', v_is_master, 'role_tag', v_role_tag, 'session_id', v_session_id),
    v_ua,
    v_session_id,
    v_ip
  );

  RETURN jsonb_build_object(
    'success', true,
    'station_code', v_station.station_code,
    'station_name', v_station.station_name,
    'drive_folder_name', COALESCE(v_station.drive_folder_name, v_station.station_name),
    'allowed_module', v_station.allowed_module,
    'is_supervisor', v_is_master,
    'supervisor_role', v_role_tag,
    'session_token', v_token,
    'session_id', v_session_id,
    'actor_name', v_actor,
    'bound_actor_name', v_actor,
    'expires_at', v_expires
  );
END;
$function$;

-- 4. Xác thực phiên: tra bảng phiên, gán ngữ cảnh người thao tác cho các RPC phía sau
CREATE OR REPLACE FUNCTION public.fn_verify_station_token(p_station_code text, p_session_token text)
RETURNS public.hnm_mobile_stations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_session public.hnm_station_sessions%ROWTYPE;
  v_code    text := upper(btrim(COALESCE(p_station_code, '')));
  v_token   text := btrim(COALESCE(p_session_token, ''));
BEGIN
  IF v_code = '' OR v_token = '' THEN
    RAISE EXCEPTION 'Phiên làm việc hết hạn hoặc không hợp lệ. Vui lòng nhập lại mã PIN!';
  END IF;

  SELECT * INTO v_session
  FROM public.hnm_station_sessions
  WHERE session_token_hash = public.fn_station_token_hash(v_token)
    AND station_code = v_code
    AND revoked_at IS NULL
    AND expires_at > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Phiên làm việc hết hạn hoặc không hợp lệ. Vui lòng nhập lại mã PIN!';
  END IF;

  SELECT * INTO v_station
  FROM public.hnm_mobile_stations
  WHERE station_code = v_code AND is_active IS TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Phiên làm việc hết hạn hoặc không hợp lệ. Vui lòng nhập lại mã PIN!';
  END IF;

  PERFORM set_config('hnm.kiosk_session_id', v_session.id::text, true);
  PERFORM set_config('hnm.kiosk_actor', v_session.actor_name, true);
  PERFORM set_config('hnm.kiosk_is_master', CASE WHEN v_session.is_master THEN 'on' ELSE 'off' END, true);
  PERFORM set_config('hnm.kiosk_station', v_station.station_code, true);

  RETURN v_station;
END;
$function$;

-- 5. Đăng xuất: thu hồi phiên ngay tại server (bấm "Khóa ca" hoặc tự khóa khi không thao tác)
CREATE OR REPLACE FUNCTION public.fn_station_logout(p_station_code text, p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_code text := upper(btrim(COALESCE(p_station_code, '')));
  v_session public.hnm_station_sessions%ROWTYPE;
BEGIN
  UPDATE public.hnm_station_sessions
  SET revoked_at = now(), revoked_reason = 'LOGOUT'
  WHERE session_token_hash = public.fn_station_token_hash(btrim(COALESCE(p_session_token, '')))
    AND station_code = v_code
    AND revoked_at IS NULL
  RETURNING * INTO v_session;

  IF FOUND THEN
    INSERT INTO public.hnm_station_audit_logs (station_code, actor_name, action_type, payload, session_id, client_ip)
    VALUES (v_code, v_session.actor_name, 'LOGOUT', '{}'::jsonb, v_session.id, public.fn_station_client_ip());
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_station_get_tasks(p_station_code text, p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
BEGIN
  BEGIN
    v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', 'Phiên làm việc đã hết hạn');
  END;

  RETURN jsonb_build_object(
    'success', true,
    'station_code', v_station.station_code,
    'station_name', v_station.station_name,
    'allowed_module', v_station.allowed_module,
    'actor_name', public.fn_kiosk_current_actor(),
    'is_master', public.fn_kiosk_is_master()
  );
END;
$function$;

-- 6. Ghi thao tác: người thao tác lấy từ phiên; chống bấm trùng theo phiên (không chặn người khác cùng trạm)
CREATE OR REPLACE FUNCTION public.fn_station_submit_action(
  p_station_code text,
  p_session_token text,
  p_actor_name text,
  p_action_type text,
  p_reference_code text DEFAULT NULL::text,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_device_info text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_session_id uuid;
  v_actor text;
  v_action text := upper(btrim(COALESCE(p_action_type, '')));
  v_last_created timestamptz;
  v_log_id uuid;
BEGIN
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_session_id := public.fn_kiosk_current_session_id();
  v_actor := COALESCE(public.fn_kiosk_current_actor(), NULLIF(btrim(p_actor_name), ''), 'Nhân viên ca');

  IF v_action = '' OR v_action !~ '^[A-Z0-9_:-]{2,64}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Mã thao tác không hợp lệ');
  END IF;

  SELECT created_at INTO v_last_created
  FROM public.hnm_station_audit_logs
  WHERE session_id = v_session_id AND action_type = v_action
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_last_created IS NOT NULL AND (now() - v_last_created) < INTERVAL '2 seconds' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Thao tác quá nhanh, vui lòng đợi 2 giây');
  END IF;

  INSERT INTO public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, device_info, session_id, client_ip
  )
  VALUES (
    v_station.station_code,
    v_actor,
    v_action,
    NULLIF(btrim(COALESCE(p_reference_code, '')), ''),
    COALESCE(p_payload, '{}'::jsonb)
      || CASE WHEN NULLIF(btrim(p_actor_name), '') IS NOT NULL AND btrim(p_actor_name) <> v_actor
              THEN jsonb_build_object('declared_actor', btrim(p_actor_name)) ELSE '{}'::jsonb END,
    left(p_device_info, 300),
    v_session_id,
    public.fn_station_client_ip()
  )
  RETURNING id INTO v_log_id;

  RETURN jsonb_build_object(
    'success', true,
    'log_id', v_log_id,
    'station_code', v_station.station_code,
    'recorded_at', now()
  );
END;
$function$;

-- 7. RPC quản trị trạm: chỉ ADMIN / MANAGER
CREATE OR REPLACE FUNCTION public.fn_station_require_admin()
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR COALESCE(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'MANAGER') THEN
    RAISE EXCEPTION 'Chỉ Quản trị hệ thống hoặc Quản lý mới được quản lý mã PIN trạm';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_admin_list_stations()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM public.fn_station_require_admin();
  RETURN COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'station_code', s.station_code,
          'station_name', s.station_name,
          'allowed_module', s.allowed_module,
          'session_expires_at', s.session_expires_at,
          'failed_attempts', s.failed_attempts,
          'locked_until', s.locked_until,
          'is_active', s.is_active,
          'updated_at', s.updated_at,
          'active_sessions', (
            SELECT count(*) FROM public.hnm_station_sessions x
            WHERE x.station_code = s.station_code AND x.revoked_at IS NULL AND x.expires_at > now()
          )
        )
        ORDER BY s.created_at ASC
      )
      FROM public.hnm_mobile_stations s
    ),
    '[]'::jsonb
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_admin_upsert_station(
  p_station_code text,
  p_station_name text,
  p_allowed_module text,
  p_new_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_code text := upper(btrim(COALESCE(p_station_code, '')));
  v_pin  text := btrim(COALESCE(p_new_pin, ''));
BEGIN
  PERFORM public.fn_station_require_admin();

  IF v_code !~ '^[A-Z0-9_]{3,40}$' THEN
    RAISE EXCEPTION 'Mã trạm chỉ gồm chữ in hoa, số, dấu gạch dưới (3–40 ký tự)';
  END IF;

  IF v_code IN ('APPROVE_KE_TOAN', 'APPROVE_TQL') THEN
    IF v_pin !~ '^[0-9]{6}$' THEN
      RAISE EXCEPTION 'PIN kiểm soát (Kế toán / TQL) mở được mọi trạm nên bắt buộc đủ 6 chữ số';
    END IF;
  ELSIF v_pin !~ '^[0-9]{4,6}$' THEN
    RAISE EXCEPTION 'Mã PIN phải gồm 4–6 chữ số';
  END IF;

  INSERT INTO public.hnm_mobile_stations (
    station_code, station_name, allowed_module, pin_hash,
    session_token, active_session_token, session_expires_at,
    failed_attempts, locked_until, is_active, updated_at
  )
  VALUES (
    v_code,
    btrim(p_station_name),
    upper(btrim(p_allowed_module)),
    extensions.crypt(v_pin, extensions.gen_salt('bf'::text)),
    NULL, NULL, NULL,
    0, NULL, true, now()
  )
  ON CONFLICT (station_code) DO UPDATE SET
    station_name         = EXCLUDED.station_name,
    allowed_module       = EXCLUDED.allowed_module,
    pin_hash             = EXCLUDED.pin_hash,
    session_token        = NULL,
    active_session_token = NULL,
    session_expires_at   = NULL,
    failed_attempts      = 0,
    locked_until         = NULL,
    is_active            = true,
    updated_at           = now();

  -- Đổi PIN thì thu hồi toàn bộ phiên đang mở của trạm
  UPDATE public.hnm_station_sessions
  SET revoked_at = now(), revoked_reason = 'PIN_CHANGED'
  WHERE station_code = v_code AND revoked_at IS NULL;

  INSERT INTO public.hnm_station_audit_logs (station_code, actor_name, action_type, payload)
  VALUES (v_code, COALESCE(auth.uid()::text, 'system'), 'ADMIN_UPSERT_STATION',
          jsonb_build_object('allowed_module', upper(btrim(p_allowed_module))));

  RETURN jsonb_build_object(
    'success', true,
    'station_code', v_code,
    'message', 'Đã cập nhật trạm và làm mới toàn bộ phiên truy cập'
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_admin_revoke_station_sessions(p_station_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_code text := upper(btrim(COALESCE(p_station_code, '')));
  v_count integer;
BEGIN
  PERFORM public.fn_station_require_admin();

  UPDATE public.hnm_station_sessions
  SET revoked_at = now(), revoked_reason = 'ADMIN_REVOKE'
  WHERE (v_code = '' OR station_code = v_code) AND revoked_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.hnm_mobile_stations
  SET locked_until = NULL, failed_attempts = 0, updated_at = now()
  WHERE v_code = '' OR station_code = v_code;

  DELETE FROM public.hnm_station_login_attempts
  WHERE success = false AND (v_code = '' OR station_code = v_code);

  INSERT INTO public.hnm_station_audit_logs (station_code, actor_name, action_type, payload)
  VALUES (COALESCE(NULLIF(v_code, ''), 'ALL'), COALESCE(auth.uid()::text, 'system'), 'ADMIN_REVOKE_SESSIONS',
          jsonb_build_object('revoked', v_count));

  RETURN jsonb_build_object('success', true, 'revoked', v_count);
END;
$function$;

-- 8. Quyền thực thi
REVOKE ALL ON FUNCTION public.fn_station_client_ip() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_station_token_hash(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_verify_station_token(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_station_require_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_admin_list_stations() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_admin_upsert_station(text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_admin_revoke_station_sessions(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_admin_list_stations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_admin_upsert_station(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_admin_revoke_station_sessions(text) TO authenticated;

REVOKE ALL ON FUNCTION public.fn_station_login_pin(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_station_logout(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_station_get_tasks(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.fn_station_submit_action(text, text, text, text, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_station_login_pin(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_station_logout(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_station_get_tasks(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_station_submit_action(text, text, text, text, text, jsonb, text) TO anon, authenticated;

-- Phiên cũ dạng 1 token/trạm không còn hiệu lực
UPDATE public.hnm_mobile_stations SET session_token = NULL, active_session_token = NULL;
