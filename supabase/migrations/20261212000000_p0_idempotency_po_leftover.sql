-- P0: idempotency cho tạo PO từ phần thiếu, nhận hàng PO, báo cáo thức ăn thừa kiosk,
--     và duyệt thức ăn thừa bằng PIN.
-- BẢN NHÁP: chưa apply lên production. Cần review + chạy thử trên PGlite trước.
--
-- Cách làm: giữ nguyên thân hàm cũ (đổi tên thành *_core, thu hồi quyền gọi trực tiếp),
-- thêm hàm bọc cùng tên cũ nhận thêm khoá idempotency. Cùng khoá -> trả lại kết quả cũ,
-- không chạy lại. Không có khoá -> chạy như cũ (tương thích ngược khi frontend chưa cập nhật).
-- Không mở quyền mới cho anon. Không đổi blocksPatientMealDelivery.

-- ---------------------------------------------------------------------------
-- 1. Bảng nhớ kết quả. Chỉ hàm security definer ghi; không ai khác đọc/ghi trực tiếp.
-- ---------------------------------------------------------------------------
create table if not exists public.hnm_rpc_idempotency (
  rpc          text        not null,
  scope        text        not null,  -- auth.uid() hoặc station_code, tránh đụng khoá giữa các người dùng
  key          text        not null,
  request_hash text        not null,
  response     jsonb,
  created_at   timestamptz not null default now(),
  primary key (rpc, scope, key)
);

create index if not exists hnm_rpc_idempotency_created_at_idx
  on public.hnm_rpc_idempotency (created_at);

alter table public.hnm_rpc_idempotency enable row level security;
-- Cố ý KHÔNG tạo policy: mặc định từ chối mọi truy cập trực tiếp.
revoke all on table public.hnm_rpc_idempotency from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Helper. Trả NULL nếu lần này được quyền chạy; trả jsonb đã lưu nếu là lần lặp.
--    insert ... on conflict do nothing chờ giao dịch đang giữ cùng khoá commit/rollback,
--    nên hai request đồng thời cùng khoá không bao giờ cùng chạy.
-- ---------------------------------------------------------------------------
create or replace function public._hnm_idem_claim(
  p_rpc text, p_scope text, p_key text, p_hash text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rows integer;
  v_row  public.hnm_rpc_idempotency%rowtype;
begin
  insert into public.hnm_rpc_idempotency (rpc, scope, key, request_hash)
  values (p_rpc, p_scope, p_key, p_hash)
  on conflict (rpc, scope, key) do nothing;
  get diagnostics v_rows = row_count;

  if v_rows = 1 then
    return null;
  end if;

  select * into v_row
  from public.hnm_rpc_idempotency
  where rpc = p_rpc and scope = p_scope and key = p_key;

  if v_row.request_hash <> p_hash then
    raise exception 'Khoá idempotency % đã dùng cho một yêu cầu khác nội dung', p_key
      using errcode = '22023';
  end if;

  -- response null chỉ xảy ra nếu lần chạy trước chưa lưu kết quả; coi như đã xử lý.
  return coalesce(v_row.response, jsonb_build_object('success', true, 'idempotent_replay', true));
end;
$$;

create or replace function public._hnm_idem_store(
  p_rpc text, p_scope text, p_key text, p_response jsonb
) returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.hnm_rpc_idempotency
     set response = p_response
   where rpc = p_rpc and scope = p_scope and key = p_key;
$$;

revoke all on function public._hnm_idem_claim(text, text, text, text) from public, anon, authenticated;
revoke all on function public._hnm_idem_store(text, text, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. fn_create_po_from_deficit: thêm p_idempotency_key.
--    Thân cũ -> _fn_create_po_from_deficit_core (không ai gọi trực tiếp).
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.fn_create_po_from_deficit(uuid[], date, text)') is not null
     and to_regprocedure('public._fn_create_po_from_deficit_core(uuid[], date, text)') is null then
    alter function public.fn_create_po_from_deficit(uuid[], date, text)
      rename to _fn_create_po_from_deficit_core;
  end if;
end;
$$;

create or replace function public.fn_create_po_from_deficit(
  p_requisition_ids uuid[],
  p_target_delivery_date date default null,
  p_notes text default null,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_scope  text := coalesce(auth.uid()::text, '');
  v_hash   text;
  v_cached jsonb;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  if p_idempotency_key is null then
    return public._fn_create_po_from_deficit_core(p_requisition_ids, p_target_delivery_date, p_notes);
  end if;

  v_hash := md5(
    coalesce((select array_agg(x order by x) from unnest(p_requisition_ids) x)::text, '')
    || '|' || coalesce(p_target_delivery_date::text, '')
    || '|' || coalesce(p_notes, '')
  );

  v_cached := public._hnm_idem_claim('fn_create_po_from_deficit', v_scope, p_idempotency_key, v_hash);
  if v_cached is not null then
    return v_cached;
  end if;

  v_result := public._fn_create_po_from_deficit_core(p_requisition_ids, p_target_delivery_date, p_notes);
  perform public._hnm_idem_store('fn_create_po_from_deficit', v_scope, p_idempotency_key, v_result);
  return v_result;
end;
$$;

do $$
begin
  if to_regprocedure('public._fn_create_po_from_deficit_core(uuid[], date, text)') is not null then
    revoke all on function public._fn_create_po_from_deficit_core(uuid[], date, text) from public, anon, authenticated;
  end if;
end;
$$;
revoke all on function public.fn_create_po_from_deficit(uuid[], date, text, text) from public, anon;
grant execute on function public.fn_create_po_from_deficit(uuid[], date, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. fn_receive_purchase_order(uuid, jsonb, text): hàm cũ đã có tham số khoá nhưng BỎ QUA nó,
--    và đọc status không khoá dòng -> hai request đồng thời cùng nhập kho + cùng ghi công nợ.
--    Hàm bọc: claim khoá, khoá dòng PO (for update), rồi gọi thân cũ.
--    Khoá dòng PO còn chặn trùng khi hai người dùng khoá idempotency KHÁC nhau.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.fn_receive_purchase_order(uuid, jsonb, text)') is not null
     and to_regprocedure('public._fn_receive_purchase_order_core(uuid, jsonb, text)') is null then
    alter function public.fn_receive_purchase_order(uuid, jsonb, text)
      rename to _fn_receive_purchase_order_core;
  end if;
end;
$$;

create or replace function public.fn_receive_purchase_order(
  p_po_id uuid,
  p_received_items jsonb,
  p_idempotency_key text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_scope  text := coalesce(auth.uid()::text, '');
  v_cached jsonb;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  if p_idempotency_key is not null then
    v_cached := public._hnm_idem_claim(
      'fn_receive_purchase_order', v_scope, p_idempotency_key,
      md5(p_po_id::text || '|' || coalesce(p_received_items::text, ''))
    );
    if v_cached is not null then
      return v_cached;
    end if;
  end if;

  -- Khoá dòng PO: request thứ hai chờ, rồi thấy status = COMPLETED và bị thân cũ từ chối.
  perform 1 from public.hnm_purchase_orders where id = p_po_id for update;

  v_result := public._fn_receive_purchase_order_core(p_po_id, p_received_items, p_idempotency_key);

  if p_idempotency_key is not null then
    perform public._hnm_idem_store('fn_receive_purchase_order', v_scope, p_idempotency_key, v_result);
  end if;
  return v_result;
end;
$$;

do $$
begin
  if to_regprocedure('public._fn_receive_purchase_order_core(uuid, jsonb, text)') is not null then
    revoke all on function public._fn_receive_purchase_order_core(uuid, jsonb, text) from public, anon, authenticated;
  end if;
end;
$$;
revoke all on function public.fn_receive_purchase_order(uuid, jsonb, text) from public, anon;
grant execute on function public.fn_receive_purchase_order(uuid, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. fn_kiosk_create_leftover_meal: thêm p_client_request_id (sinh ở client, lưu trong outbox).
--    Kiểm tra session token TRƯỚC khi claim để anon không có token không ghi rác vào bảng nhớ.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.fn_kiosk_create_leftover_meal(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text)') is not null
     and to_regprocedure('public._fn_kiosk_create_leftover_meal_core(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text)') is null then
    alter function public.fn_kiosk_create_leftover_meal(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text)
      rename to _fn_kiosk_create_leftover_meal_core;
  end if;
end;
$$;

create or replace function public.fn_kiosk_create_leftover_meal(
  p_station_code text,
  p_session_token text,
  p_report_date date,
  p_floor_code text,
  p_meal_session text,
  p_leftover_category text,
  p_weight_kg numeric,
  p_reported_by text,
  p_notes text default ''::text,
  p_evidence_url text default ''::text,
  p_stream_type text default 'TYPE_1_CANTEEN'::text,
  p_sub_reason text default null,
  p_drive_file_url text default null,
  p_drive_file_path text default null,
  p_client_request_id text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_cached jsonb;
  v_result jsonb;
begin
  if p_client_request_id is null then
    return public._fn_kiosk_create_leftover_meal_core(
      p_station_code, p_session_token, p_report_date, p_floor_code, p_meal_session,
      p_leftover_category, p_weight_kg, p_reported_by, p_notes, p_evidence_url,
      p_stream_type, p_sub_reason, p_drive_file_url, p_drive_file_path
    );
  end if;

  -- Ném lỗi nếu token sai; chưa claim gì.
  perform public.fn_verify_station_token(p_station_code, p_session_token);

  -- Chỉ băm các trường nghiệp vụ ổn định. Cố ý KHÔNG băm notes/evidence_url/drive_*: client gắn
  -- giờ gửi vào notes và tải lại ảnh mỗi lần thử, nên các trường đó đổi giữa các lần thử lại
  -- của cùng một báo cáo và sẽ bị coi nhầm là "khác nội dung".
  v_cached := public._hnm_idem_claim(
    'fn_kiosk_create_leftover_meal', p_station_code, p_client_request_id,
    md5(concat_ws('|', p_report_date::text, p_floor_code, p_meal_session, p_leftover_category,
                  p_weight_kg::text, p_reported_by, p_stream_type))
  );
  if v_cached is not null then
    return v_cached;
  end if;

  v_result := public._fn_kiosk_create_leftover_meal_core(
    p_station_code, p_session_token, p_report_date, p_floor_code, p_meal_session,
    p_leftover_category, p_weight_kg, p_reported_by, p_notes, p_evidence_url,
    p_stream_type, p_sub_reason, p_drive_file_url, p_drive_file_path
  );
  perform public._hnm_idem_store('fn_kiosk_create_leftover_meal', p_station_code, p_client_request_id, v_result);
  return v_result;
end;
$$;

do $$
begin
  if to_regprocedure('public._fn_kiosk_create_leftover_meal_core(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text)') is not null then
    revoke all on function public._fn_kiosk_create_leftover_meal_core(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text) from public, anon, authenticated;
  end if;
end;
$$;
revoke all on function public.fn_kiosk_create_leftover_meal(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text, text) from public;
-- Giữ nguyên phạm vi quyền hiện tại của RPC kiosk (anon + authenticated, có session token).
grant execute on function public.fn_kiosk_create_leftover_meal(text, text, date, text, text, text, numeric, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. fn_approve_leftover_meal_with_pin: gọi lần hai không được nối thêm dấu duyệt vào notes
--    và không được ghi thêm audit log. Giữ nguyên toàn bộ logic PIN/khoá 15 phút.
--    CHƯA đổi quyền anon (xem ghi chú bảo mật bên dưới).
-- ---------------------------------------------------------------------------
create or replace function public.fn_approve_leftover_meal_with_pin(
  p_record_id uuid,
  p_approver_role text,
  p_approver_name text,
  p_pin text
) returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_station_code text;
  v_role_label text;
  v_station public.hnm_mobile_stations%rowtype;
  v_stamp text;
  v_next_fail integer;
  v_updated integer;
begin
  if upper(trim(p_approver_role)) = 'KE_TOAN' then
    v_station_code := 'APPROVE_KE_TOAN';
    v_role_label := 'Kế toán';
  elsif upper(trim(p_approver_role)) = 'TQL' then
    v_station_code := 'APPROVE_TQL';
    v_role_label := 'TQL';
  else
    return jsonb_build_object('success', false, 'error', 'Vai trò duyệt phải là Kế toán hoặc TQL');
  end if;

  if length(trim(coalesce(p_approver_name, ''))) < 2 then
    return jsonb_build_object('success', false, 'error', 'Vui lòng nhập họ tên người duyệt');
  end if;

  select * into v_station
  from public.hnm_mobile_stations
  where station_code = v_station_code and is_active is true;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Chưa cấu hình mã PIN cho vai trò này');
  end if;

  if v_station.locked_until is not null and v_station.locked_until > now() then
    return jsonb_build_object(
      'success', false,
      'error', 'Vai trò duyệt đang tạm khóa 15 phút do nhập sai mã PIN nhiều lần'
    );
  end if;

  if v_station.pin_hash is null
     or v_station.pin_hash <> extensions.crypt(trim(coalesce(p_pin, '')), v_station.pin_hash) then
    v_next_fail := coalesce(v_station.failed_attempts, 0) + 1;
    update public.hnm_mobile_stations
    set failed_attempts = v_next_fail,
        locked_until    = case when v_next_fail >= 5 then now() + interval '15 minutes' else null end,
        updated_at      = now()
    where id = v_station.id;

    return jsonb_build_object(
      'success', false,
      'error', 'Mã PIN duyệt không chính xác (còn ' || greatest(0, 5 - v_next_fail) || ' lần thử)'
    );
  end if;

  update public.hnm_mobile_stations
  set failed_attempts = 0, locked_until = null, updated_at = now()
  where id = v_station.id;

  v_stamp := '[ĐÃ DUYỆT: ' || trim(p_approver_name) || ' (' || v_role_label || ') - ' ||
             to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM') || ']';

  -- Chỉ chuyển trạng thái một lần. Request đồng thời thứ hai chờ khoá dòng rồi thấy 0 dòng khớp.
  update public.hnm_leftover_meals
  set status = 'REVIEWED',
      notes = trim(coalesce(notes, '') || ' ' || v_stamp)
  where id = p_record_id
    and status is distinct from 'REVIEWED';
  get diagnostics v_updated = row_count;

  if v_updated = 0 then
    if not exists (select 1 from public.hnm_leftover_meals where id = p_record_id) then
      return jsonb_build_object('success', false, 'error', 'Không tìm thấy báo cáo thức ăn thừa');
    end if;
    return jsonb_build_object('success', true, 'already_reviewed', true);
  end if;

  insert into public.hnm_station_audit_logs (station_code, actor_name, action_type, reference_code, payload)
  values (
    v_station_code,
    trim(p_approver_name),
    'APPROVE_LEFTOVER_MEAL',
    p_record_id::text,
    jsonb_build_object('role', v_role_label)
  );

  return jsonb_build_object('success', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- GHI CHÚ NGOÀI PHẠM VI (không sửa ở migration này, cần quyết định riêng):
--  * fn_approve_leftover_meal_with_pin và fn_verify_meal_sample_stage đang mở cho anon bằng PIN,
--    không dùng session token -> trái quy tắc dự án. Cần migration bảo mật riêng.
--  * fn_receive_purchase_order(uuid, varchar) (bản cũ, mã lô random, không khoá) vẫn còn và gọi được.
--  * fn_create_po_from_requisition(jsonb) và fn_receive_po_and_create_debt(...) dùng bảng cũ
--    (suppliers, products, supplier_debts) và không kiểm quyền; fn_create_po_from_requisition còn
--    chọn nhà cung cấp bằng "select supplier_id from suppliers limit 1".
--  * hnm_rpc_idempotency cần job dọn bản ghi cũ (đề xuất giữ 30 ngày).
-- ---------------------------------------------------------------------------
