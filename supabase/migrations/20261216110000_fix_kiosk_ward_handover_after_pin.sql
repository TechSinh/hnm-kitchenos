-- T-0171: sửa kiosk bàn giao khoa gãy từ 20261216080000.
-- Nguyên nhân: fn_kiosk_confirm_ward_handover gọi verify_and_confirm_ward_handover với p_courier_code = tên người dùng kiosk
-- và không có token ca, nên hàm đó (nay kiểm GNBL01..10 + token ca) luôn ném COURIER_CODE_INVALID / SESSION_INVALID.
-- Cách sửa: kiosk tự upsert biên bản (đã xác thực bằng token trạm); hàm 12 tham số giữ nguyên cho giao hàng đăng nhập PIN.
-- create or replace giữ nguyên quyền (anon/authenticated/service_role đã cấp ở 20261201000002).
-- Hoàn tác: docs/rollback/20261216110000_fix_kiosk_ward_handover_after_pin.undo.sql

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
  v_slip_id uuid;
  v_floor text;
  v_reported integer;
  v_delivered integer;
  v_time text;
  v_temp_text text;
  v_temp_num numeric(5, 2);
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

  -- Trạm đã xác thực bằng token phiên kiosk ở trên, nên KHÔNG đi qua verify_and_confirm_ward_handover
  -- (hàm đó từ 20261216080000 đòi mã GNBLxx + token ca của tài khoản bếp/giao hàng, kiosk không có).
  v_floor := nullif(btrim(coalesce(p_payload->>'floor_label', '')), '');
  v_reported := greatest(0, coalesce(nullif(p_payload->>'total_reported', '')::integer, 0));
  v_delivered := greatest(0, coalesce(nullif(p_payload->>'total_delivered', '')::integer, 0));
  v_time := coalesce(nullif(btrim(coalesce(p_payload->>'actual_time', '')), ''), to_char(timezone('Asia/Ho_Chi_Minh', now()), 'HH24:MI'));
  v_temp_text := nullif(btrim(coalesce(p_payload->>'delivery_temp', '')), '');
  begin
    v_temp_num := nullif(regexp_replace(coalesce(v_temp_text, ''), '[^0-9\.]', '', 'g'), '')::numeric(5, 2);
  exception when others then
    v_temp_num := null;
  end;

  select id into v_slip_id
  from public.hnm_handover_slips
  where handover_date = v_date
    and lower(btrim(coalesce(department_name, ''))) = lower(v_dept)
    and (v_session in ('', 'ALL', 'ALL_SLOTS') or coalesce(meal_session, '') = v_session)
  order by created_at desc nulls last
  limit 1;

  if v_slip_id is not null then
    update public.hnm_handover_slips
    set meal_session = case when v_session <> '' then v_session else meal_session end,
        floor_label = coalesce(v_floor, floor_label),
        actual_time = v_time,
        received_by = coalesce(btrim(p_payload->>'received_by'), received_by),
        total_reported = case when v_reported > 0 then v_reported else total_reported end,
        total_delivered = case when v_delivered > 0 then v_delivered else total_delivered end,
        delivery_temp = coalesce(v_temp_text, delivery_temp),
        delivery_temp_c = coalesce(v_temp_num, delivery_temp_c),
        status = 'COMPLETED', is_verified = true, verified_at = now(), updated_at = now()
    where id = v_slip_id;
  else
    insert into public.hnm_handover_slips (
      handover_date, department_name, meal_session, floor_label, actual_time, received_by,
      total_reported, total_delivered, delivery_temp, delivery_temp_c, status, is_verified, verified_at, created_at, updated_at
    ) values (
      v_date, v_dept, nullif(v_session, ''), v_floor, v_time, btrim(p_payload->>'received_by'),
      v_reported, v_delivered, v_temp_text, v_temp_num, 'COMPLETED', true, now(), now(), now()
    );
  end if;

  if cardinality(v_order_ids) > 0 then
    update public.hnm_therapeutic_orders set status = 'Delivered' where id::text = any(v_order_ids);
  end if;
  v_confirmed := v_actor;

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
