-- T-0006 (phương án b, người dùng chọn 2026-12-12): hai RPC dùng PIN không còn mở cho anon.
-- Trạm kiosk (anon key) gọi bản bọc có session token; người dùng đăng nhập (authenticated) giữ gọi bản gốc.
--  * fn_kiosk_approve_leftover_meal: phiên hợp lệ (fn_verify_station_token) + trạm module LEFTOVER_APPROVAL
--    (hoặc phiên master Kế toán/TQL), rồi gọi fn_approve_leftover_meal_with_pin (vẫn kiểm PIN Kế toán/TQL).
--  * fn_kiosk_verify_meal_sample_stage: phiên hợp lệ + trạm module MEAL_SAMPLE / MEAL_SAMPLE_STAGE_2 /
--    MEAL_SAMPLE_STAGE_3 (hoặc phiên master), rồi gọi fn_verify_meal_sample_stage (vẫn kiểm PIN bộ phận).
-- PIN giữ vai trò xác nhận người duyệt; session token chứng minh thiết bị đã qua đăng nhập trạm có giới hạn thử sai theo IP/trạm.
-- Migration này CHỈ thêm hàm bọc (an toàn khi frontend cũ còn chạy). Thu hồi anon của hai hàm gốc ở
-- 20261212140000_revoke_anon_pin_rpcs.sql, apply SAU khi người dùng deploy frontend mới (kiosk gọi hàm bọc).

create or replace function public.fn_kiosk_approve_leftover_meal(
  p_station_code text,
  p_session_token text,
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
  v_station public.hnm_mobile_stations%rowtype;
begin
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  if not (v_station.allowed_module = 'LEFTOVER_APPROVAL' or public.fn_kiosk_is_master()) then
    return jsonb_build_object('success', false, 'error', 'Trạm này không được phép duyệt thức ăn thừa');
  end if;

  return public.fn_approve_leftover_meal_with_pin(p_record_id, p_approver_role, p_approver_name, p_pin);
end;
$$;

create or replace function public.fn_kiosk_verify_meal_sample_stage(
  p_station_code text,
  p_session_token text,
  p_sample_id uuid,
  p_target_stage text,
  p_actor_name text,
  p_pin text,
  p_notes text default ''
) returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_station public.hnm_mobile_stations%rowtype;
begin
  v_station := public.fn_verify_station_token(p_station_code, p_session_token);

  if not (coalesce(v_station.allowed_module, '') in ('MEAL_SAMPLE', 'MEAL_SAMPLE_STAGE_2', 'MEAL_SAMPLE_STAGE_3')
          or public.fn_kiosk_is_master()) then
    return jsonb_build_object('success', false, 'error', 'Trạm này không được phép xác nhận suất ăn mẫu');
  end if;

  return public.fn_verify_meal_sample_stage(p_sample_id, p_target_stage, p_actor_name, p_pin, p_notes);
end;
$$;

revoke all on function public.fn_kiosk_approve_leftover_meal(text, text, uuid, text, text, text) from public;
revoke all on function public.fn_kiosk_verify_meal_sample_stage(text, text, uuid, text, text, text, text) from public;
grant execute on function public.fn_kiosk_approve_leftover_meal(text, text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.fn_kiosk_verify_meal_sample_stage(text, text, uuid, text, text, text, text) to anon, authenticated;
