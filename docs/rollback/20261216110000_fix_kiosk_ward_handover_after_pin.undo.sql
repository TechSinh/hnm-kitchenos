-- Hoàn tác 20261216110000: trả hàm kiosk về bản 20261212160000 (gọi verify_and_confirm_ward_handover; sẽ lỗi lại nếu 080000 còn hiệu lực).

create or replace function public.fn_kiosk_confirm_ward_handover(p_station_code text, p_session_token text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_station public.hnm_mobile_stations%rowtype;
  v_actor text;
  v_dept text := btrim(coalesce(p_payload->>'department_name', ''));
  v_session text := btrim(coalesce(p_payload->>'meal_session', ''));
  v_date date;
  v_signature text := nullif(btrim(coalesce(p_payload->>'signature_url', '')), '');
  v_order_ids text[];
  v_confirmed text;
begin
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := coalesce(public.fn_kiosk_current_actor(), 'Tổ giao nhận');

  if coalesce(v_station.allowed_module, '') not in ('DELIVERY_HANDOVER', 'LEFTOVER_APPROVAL') then
    raise exception 'Trạm % không có quyền xác nhận bàn giao suất ăn tại khoa', v_station.station_code;
  end if;

  begin
    v_date := coalesce(nullif(p_payload->>'handover_date', '')::date, (timezone('Asia/Ho_Chi_Minh', now()))::date);
  exception when others then
    raise exception 'Ngày bàn giao không hợp lệ';
  end;

  if v_dept = '' then
    raise exception 'Thiếu tên khoa phòng bàn giao';
  end if;
  if nullif(btrim(coalesce(p_payload->>'received_by', '')), '') is null then
    raise exception 'Thiếu họ tên người nhận tại khoa (C_5.BV08-BM)';
  end if;

  -- Xếp hàng các lần xác nhận đồng thời cùng (ngày, khoa, khung bữa) để không chèn trùng biên bản.
  perform pg_advisory_xact_lock(hashtextextended('ward_handover|' || v_date::text || '|' || lower(v_dept) || '|' || lower(v_session), 0));

  select coalesce(array_agg(x), array[]::text[]) into v_order_ids
  from jsonb_array_elements_text(coalesce(p_payload->'order_ids', '[]'::jsonb)) as x;

  v_confirmed := public.verify_and_confirm_ward_handover(
    p_courier_code => v_actor,
    p_order_ids => v_order_ids,
    p_handover_date => v_date,
    p_department_name => v_dept,
    p_meal_session => v_session,
    p_floor_label => nullif(btrim(coalesce(p_payload->>'floor_label', '')), ''),
    p_total_reported => coalesce(nullif(p_payload->>'total_reported', '')::integer, 0),
    p_total_delivered => coalesce(nullif(p_payload->>'total_delivered', '')::integer, 0),
    p_actual_time => nullif(btrim(coalesce(p_payload->>'actual_time', '')), ''),
    p_delivery_temp => nullif(btrim(coalesce(p_payload->>'delivery_temp', '')), ''),
    p_received_by => btrim(p_payload->>'received_by')
  );

  update public.hnm_handover_slips
  set delivered_by = v_actor,
      signature_data = coalesce(v_signature, signature_data),
      updated_at = now()
  where handover_date = v_date
    and lower(btrim(coalesce(department_name, ''))) = lower(v_dept)
    and (v_session in ('', 'ALL', 'ALL_SLOTS') or coalesce(meal_session, '') = v_session);

  insert into public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  values (
    v_station.station_code,
    v_actor,
    'WARD_HANDOVER',
    v_dept || ' (' || coalesce(nullif(v_session, ''), 'ALL') || ')',
    jsonb_build_object(
      'handover_date', v_date,
      'portions', p_payload->'total_delivered',
      'received_by', p_payload->>'received_by',
      'actual_time', p_payload->>'actual_time',
      'temp', p_payload->>'delivery_temp',
      'signed', v_signature is not null,
      'overdue_reason', p_payload->>'overdue_reason'
    ),
    public.fn_kiosk_current_session_id(),
    public.fn_station_client_ip()
  );

  return jsonb_build_object('success', true, 'confirmed_by', coalesce(nullif(v_confirmed, ''), v_actor));
end;
$function$;
