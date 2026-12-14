-- T-0007: rà RPC anon/kiosk (production sống 2026-12-12). Kết quả và sửa:
--  1. get_dashboard_stats_v2(text): security definer, KHÔNG search_path, anon gọi được và trả doanh thu (sum sales_transactions)
--     cho người chưa đăng nhập. Chỉ màn hình sau đăng nhập dùng (ExecutiveDashboard.tsx, useDashboardStats.js).
--     -> đặt search_path, thu hồi anon, giữ authenticated. get_hospital_receivables(): cùng kiểu, trả hằng 0 -> cùng xử lý.
--  2. fn_kiosk_create_requisition(...): bản cũ không chống trùng, không còn nơi gọi (giao diện dùng fn_kiosk_submit_requisition
--     có client_request_id) -> thu hồi quyền. Hoàn tác = GRANT EXECUTE.
--  3. fn_kiosk_confirm_ward_handover: bàn giao là upsert theo (ngày, khoa, khung bữa) nhưng không khoá: hai lần bấm đồng thời
--     cùng thấy "chưa có biên bản" và chèn hai biên bản. Thêm pg_advisory_xact_lock theo khoá nghiệp vụ để xếp hàng.
--  4. fn_kiosk_submit_requisition: đã chống trùng bằng client_request_id + unique index, nhưng hai request đồng thời cùng
--     id thì request thua nhận lỗi unique_violation thay vì kết quả cũ. Bắt unique_violation và trả bản đã có (replayed).
-- Các RPC kiosk còn lại đã tự idempotent (warehouse_confirm_issue có FOR UPDATE + already_confirmed; warehouse_receive_batch có
-- khoá chống trùng; upsert_team_meal_order dùng ON CONFLICT; set_therapeutic_order_status/lock_team_meal_orders/mark_*_sync
-- là đặt trạng thái). fn_station_submit_action chỉ ghi nhật ký, giới hạn 2 giây/phiên.

-- Hai hàm này chỉ có trên production (không nằm trong migration/baseline giả lập) nên bọc kiểm tồn tại.
do $$
declare
  v_sig text;
begin
  foreach v_sig in array array['public.get_dashboard_stats_v2(text)', 'public.get_hospital_receivables()']
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('alter function %s set search_path = public, pg_temp', v_sig);
      execute format('revoke all on function %s from public, anon', v_sig);
      execute format('grant execute on function %s to authenticated', v_sig);
    end if;
  end loop;
end;
$$;

do $$
begin
  if to_regprocedure('public.fn_kiosk_create_requisition(text,text,date,text,text,text,text,text,jsonb,jsonb,text)') is not null then
    revoke all on function public.fn_kiosk_create_requisition(text,text,date,text,text,text,text,text,jsonb,jsonb,text) from public, anon, authenticated;
  end if;
end;
$$;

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

create or replace function public.fn_kiosk_submit_requisition(p_station_code text, p_session_token text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_station public.hnm_mobile_stations%rowtype;
  v_row     public.hnm_ingredient_requisitions%rowtype;
  v_items   jsonb := coalesce(p_payload->'items', '[]'::jsonb);
  v_request uuid;
  v_actor   text;
begin
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);
  v_actor := public.fn_kiosk_current_actor();

  if coalesce(v_station.allowed_module, '') not in ('INGREDIENT_ORDER', 'LEFTOVER_APPROVAL') then
    raise exception 'Trạm % không có quyền lập phiếu đặt hàng NVL', v_station.station_code;
  end if;

  begin
    v_request := nullif(p_payload->>'client_request_id', '')::uuid;
  exception when others then
    raise exception 'Mã chống trùng phiếu không hợp lệ';
  end;

  if v_request is not null then
    select * into v_row from public.hnm_ingredient_requisitions where client_request_id = v_request;
    if found then
      return to_jsonb(v_row) || jsonb_build_object('replayed', true);
    end if;
  end if;

  if nullif(p_payload->>'usage_date', '') is null then
    raise exception 'Thiếu ngày sử dụng nguyên vật liệu';
  end if;
  if nullif(btrim(coalesce(p_payload->>'dept_code', '')), '') is null
     or nullif(btrim(coalesce(p_payload->>'dept_name', '')), '') is null then
    raise exception 'Thiếu thông tin tổ / bộ phận đặt hàng';
  end if;
  if nullif(btrim(coalesce(p_payload->>'requester_name', '')), '') is null then
    raise exception 'Thiếu họ tên người lập phiếu';
  end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Phiếu đặt hàng phải có ít nhất 1 dòng nguyên liệu';
  end if;
  if jsonb_array_length(v_items) > 300 then
    raise exception 'Phiếu đặt hàng vượt 300 dòng, vui lòng tách phiếu';
  end if;

  begin
    insert into public.hnm_ingredient_requisitions (
      usage_date, delivery_time, meal_session, dept_code, dept_name, requester_name,
      menu_summary, items, total_items_count, status, fulfillment_status, general_notes, client_request_id
    )
    values (
      (p_payload->>'usage_date')::date,
      coalesce(nullif(btrim(coalesce(p_payload->>'delivery_time', '')), ''), '05:30'),
      coalesce(nullif(btrim(coalesce(p_payload->>'meal_session', '')), ''), 'ALL_DAY'),
      btrim(p_payload->>'dept_code'),
      btrim(p_payload->>'dept_name'),
      btrim(p_payload->>'requester_name'),
      coalesce(p_payload->'menu_summary', '[]'::jsonb),
      v_items,
      jsonb_array_length(v_items),
      'SUBMITTED',
      'SUBMITTED',
      coalesce(p_payload->>'general_notes', ''),
      v_request
    )
    returning * into v_row;
  exception when unique_violation then
    -- Hai request đồng thời cùng client_request_id: bên thua trả lại phiếu bên thắng, không báo lỗi.
    if v_request is not null then
      select * into v_row from public.hnm_ingredient_requisitions where client_request_id = v_request;
      if found then
        return to_jsonb(v_row) || jsonb_build_object('replayed', true);
      end if;
    end if;
    raise;
  end;

  insert into public.hnm_station_audit_logs (
    station_code, actor_name, action_type, reference_code, payload, session_id, client_ip
  )
  values (
    v_station.station_code,
    coalesce(v_actor, v_row.requester_name),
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

  return to_jsonb(v_row);
end;
$function$;
