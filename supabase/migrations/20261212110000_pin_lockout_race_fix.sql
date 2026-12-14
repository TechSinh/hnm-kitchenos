-- T-0006 (phần không đổi hành vi): vá cơ chế khoá PIN của 2 RPC anon dùng PIN.
-- Lỗi (đọc định nghĩa production 2026-12-12): cả hai hàm đọc hnm_mobile_stations KHÔNG khoá dòng, rồi mới cộng
-- failed_attempts. Nhiều request đoán PIN đồng thời cùng đọc failed_attempts cũ, nên bộ đếm "5 lần sai -> khoá 15 phút"
-- bị vượt qua (kẻ đoán PIN gửi song song). Sửa: SELECT ... FOR UPDATE dòng trạm để các lần thử xếp hàng.
-- Thêm pg_temp vào search_path của fn_verify_meal_sample_stage (secdef nên có pg_temp cuối).
-- KHÔNG đổi: quyền anon (xem ghi chú dưới), thông điệp, luồng trạng thái.
--
-- CÒN MỞ (cần quyết định, không làm ở đây): hai hàm vẫn grant cho anon bằng PIN, trái quy tắc "không grant anon trừ RPC
-- kiosk có session token". Cách đúng là chuyển sang session token (như kiosk_station_sessions) hoặc yêu cầu đăng nhập;
-- đổi này làm đổi cách dùng của LeftoverMealsTracker.jsx và MealSampleMobileStandalone.jsx nên chờ người dùng chọn.

create or replace function public.fn_approve_leftover_meal_with_pin(
  p_record_id uuid,
  p_approver_role text,
  p_approver_name text,
  p_pin text
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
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
  where station_code = v_station_code and is_active is true
  for update;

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
$function$;

create or replace function public.fn_verify_meal_sample_stage(
  p_sample_id uuid,
  p_target_stage text,
  p_actor_name text,
  p_pin text,
  p_notes text default ''::text
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_sample public.hnm_meal_samples%rowtype;
  v_station_code text;
  v_station public.hnm_mobile_stations%rowtype;
  v_clean_actor text;
  v_clean_notes text;
begin
  v_clean_actor := trim(coalesce(p_actor_name, ''));
  v_clean_notes := trim(coalesce(p_notes, ''));

  if v_clean_actor = '' then
    return jsonb_build_object('success', false, 'error', 'Vui lòng nhập họ tên người xác nhận');
  end if;

  if trim(coalesce(p_pin, '')) = '' then
    return jsonb_build_object('success', false, 'error', 'Vui lòng nhập mã PIN xác thực bộ phận');
  end if;

  select * into v_sample
  from public.hnm_meal_samples
  where id = p_sample_id;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Không tìm thấy hồ sơ suất ăn mẫu');
  end if;

  if p_target_stage = 'STAGE_2_CSKH_VERIFIED' then
    if v_sample.stage_status <> 'STAGE_1_SUBMITTED' then
      return jsonb_build_object('success', false, 'error', 'Hồ sơ này không ở trạng thái chờ Chặng 2');
    end if;

    if lower(v_clean_actor) = lower(trim(coalesce(v_sample.chef_name, ''))) then
      return jsonb_build_object(
        'success', false,
        'error', 'Người lập Chặng 1 (' || v_sample.chef_name || ') không được tự xác nhận Chặng 2'
      );
    end if;

    v_station_code := 'PIN_CSKH_MAU';

  elsif p_target_stage = 'STAGE_3_ACCOUNTING_LOCKED' then
    if v_sample.stage_status <> 'STAGE_2_CSKH_VERIFIED' then
      return jsonb_build_object(
        'success', false,
        'error', 'Hồ sơ phải hoàn tất Chặng 2 (CSKH xác nhận) trước khi Kế toán chốt'
      );
    end if;

    v_station_code := 'PIN_KETOAN_MAU';

  else
    return jsonb_build_object('success', false, 'error', 'Trạng thái chặng không hợp lệ');
  end if;

  select * into v_station
  from public.hnm_mobile_stations
  where station_code = v_station_code
  for update;

  if not found or v_station.is_active is false then
    return jsonb_build_object('success', false, 'error', 'Cấu hình PIN bộ phận chưa được kích hoạt');
  end if;

  if v_station.locked_until is not null and v_station.locked_until > now() then
    return jsonb_build_object(
      'success', false,
      'error', 'Bộ phận đang tạm khóa 15 phút do nhập sai PIN nhiều lần'
    );
  end if;

  if v_station.pin_hash <> extensions.crypt(trim(p_pin), v_station.pin_hash) then
    update public.hnm_mobile_stations
    set
      failed_attempts = failed_attempts + 1,
      locked_until = case
        when failed_attempts + 1 >= 5 then now() + interval '15 minutes'
        else null
      end,
      updated_at = now()
    where id = v_station.id;

    return jsonb_build_object(
      'success', false,
      'error', 'Mã PIN bộ phận không chính xác (còn ' || greatest(0, 4 - v_station.failed_attempts) || ' lần thử)'
    );
  end if;

  update public.hnm_mobile_stations
  set
    failed_attempts = 0,
    locked_until = null,
    updated_at = now()
  where id = v_station.id;

  if p_target_stage = 'STAGE_2_CSKH_VERIFIED' then
    update public.hnm_meal_samples
    set
      stage_status = 'STAGE_2_CSKH_VERIFIED',
      cskh_name = v_clean_actor,
      cskh_notes = coalesce(nullif(v_clean_notes, ''), 'CSKH đã kiểm tra ảnh và xác nhận đúng định lượng mẫu'),
      cskh_verified_at = now()
    where id = p_sample_id;
  else
    update public.hnm_meal_samples
    set
      stage_status = 'STAGE_3_ACCOUNTING_LOCKED',
      accounting_name = v_clean_actor,
      accounting_notes = coalesce(nullif(v_clean_notes, ''), 'Kế toán đã đối chiếu định lượng với BOM/giá thành'),
      accounting_locked_at = now()
    where id = p_sample_id;
  end if;

  insert into public.hnm_station_audit_logs (station_code, actor_name, action_type, reference_code, payload)
  values (
    v_station_code,
    v_clean_actor,
    p_target_stage,
    p_sample_id::text,
    jsonb_build_object(
      'sample_id', p_sample_id,
      'target_stage', p_target_stage,
      'notes', v_clean_notes
    )
  );

  return jsonb_build_object(
    'success', true,
    'stage_status', p_target_stage,
    'verified_by', v_clean_actor
  );
end;
$function$;

-- Giữ nguyên quyền hiện tại (anon + authenticated đang gọi được); create or replace không đổi grant.
