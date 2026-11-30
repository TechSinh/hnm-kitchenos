-- 1. RPC tạo phiếu đặt hàng NVL từ trạm Kiosk (xác thực PIN token, vượt qua RLS anon an toàn)
CREATE OR REPLACE FUNCTION public.fn_kiosk_submit_requisition(
  p_station_code text,
  p_session_token text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_station public.hnm_mobile_stations%ROWTYPE;
  v_code    text := upper(trim(COALESCE(p_station_code, '')));
  v_row     public.hnm_ingredient_requisitions%ROWTYPE;
BEGIN
  IF v_code = '' OR COALESCE(trim(p_session_token), '') = '' THEN
    RAISE EXCEPTION 'Thiếu thông tin xác thực phiên trạm Kiosk';
  END IF;

  -- Xác thực session_token của trạm (tự ném lỗi nếu token sai hoặc hết hạn)
  v_station := public.fn_verify_station_token(v_code, p_session_token);

  IF v_station.allowed_module NOT IN ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL')
     AND v_code NOT IN ('DAT_HANG_NVL', 'KE_TOAN_KHO', 'DOI_SOAT_THUC_AN_THUA') THEN
    RAISE EXCEPTION 'Trạm % không có quyền lập phiếu đặt hàng NVL', v_code;
  END IF;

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
    general_notes
  )
  VALUES (
    (p_payload->>'usage_date')::date,
    NULLIF(trim(COALESCE(p_payload->>'delivery_time', '')), ''),
    COALESCE(NULLIF(trim(COALESCE(p_payload->>'meal_session', '')), ''), 'ALL_DAY'),
    trim(p_payload->>'dept_code'),
    trim(p_payload->>'dept_name'),
    trim(p_payload->>'requester_name'),
    COALESCE(p_payload->'menu_summary', '[]'::jsonb),
    COALESCE(p_payload->'items', '[]'::jsonb),
    COALESCE((p_payload->>'total_items_count')::integer, jsonb_array_length(COALESCE(p_payload->'items', '[]'::jsonb))),
    COALESCE(NULLIF(trim(COALESCE(p_payload->>'status', '')), ''), 'SUBMITTED'),
    COALESCE(p_payload->>'general_notes', '')
  )
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_kiosk_submit_requisition(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_submit_requisition(text, text, jsonb) TO anon, authenticated;

-- 2. RPC cập nhật trạng thái đồng bộ Google Drive cho phiếu vừa tạo từ Kiosk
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
  v_code text := upper(trim(COALESCE(p_station_code, '')));
BEGIN
  PERFORM public.fn_verify_station_token(v_code, p_session_token);

  UPDATE public.hnm_ingredient_requisitions
  SET drive_personal_synced = COALESCE(p_drive_personal_synced, drive_personal_synced),
      drive_company_synced = COALESCE(p_drive_company_synced, drive_company_synced),
      updated_at = now()
  WHERE id = p_requisition_id;

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_kiosk_mark_requisition_drive_sync(text, text, uuid, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_kiosk_mark_requisition_drive_sync(text, text, uuid, boolean, boolean) TO anon, authenticated;