-- Chặn đọc cột nhạy cảm (lương, thuế, bảo hiểm, ngân hàng, CCCD, địa chỉ, liên hệ, hợp đồng) của
-- public.staff và cột base_salary của public.hnm_staff_profiles đối với mọi tài khoản đăng nhập.
--
-- Vì sao quyền cột: RLS chỉ lọc theo dòng; chính sách đọc `using (true)` của hai bảng này cho
-- mọi người dùng đăng nhập thấy mọi cột. Role `authenticated` dùng chung cho ADMIN lẫn thu ngân nên
-- chỉ thu hồi quyền SELECT cột mới chặn được. Cột thêm mới sau này mặc định KHÔNG đọc được.
--
-- Không ảnh hưởng: service_role (bỏ qua), hàm SECURITY DEFINER (chạy bằng chủ sở hữu, gồm
-- fn_calculate_monthly_payroll, sync_staff_profiles, các hàm kiosk), trigger lương 20261213140000.
-- Ghi (INSERT/UPDATE) giữ nguyên; chỉ đọc bị thu hẹp. Hậu quả: `select *` trên hai bảng này sẽ lỗi
-- quyền, mã client phải liệt kê cột (đã sửa ở MealDistributionHub, staffDirectory).
--
-- Đường nhập liệu: `INSERT ... ON CONFLICT DO UPDATE SET x = excluded.x` (cách supabase-js upsert chạy)
-- đòi quyền SELECT trên cột x, nên nhập Excel và đồng bộ ngân hàng/bảo hiểm sẽ hỏng nếu giữ upsert
-- trực tiếp. Hàm fn_upsert_staff bên dưới thay thế: SECURITY DEFINER, giới hạn vai trò, chỉ nhận cột
-- trong danh sách cho phép, idempotent (khóa staff_code). Trigger lương 20261213140000 vẫn áp dụng.
--
-- Hoàn tác: grant select on public.staff, public.hnm_staff_profiles to authenticated;
--           drop function public.fn_upsert_staff(jsonb);
-- Muốn cho một vai trò xem lương: thêm RPC SECURITY DEFINER giới hạn bằng has_any_role, không
-- cấp lại quyền cột.

revoke select on public.staff from authenticated, anon;
grant select (id, staff_code, full_name, position, department, job_title, status, role,
              position_code, created_at, updated_at)
  on public.staff to authenticated;

revoke select on public.hnm_staff_profiles from authenticated, anon;
grant select (id, employee_code, full_name, department, job_title, status, created_at, updated_at,
              role, user_id, skill_qualification_level, health_cert_expiry)
  on public.hnm_staff_profiles to authenticated;

create or replace function public.fn_upsert_staff(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_allowed constant text[] := array['staff_code','full_name','position','status','payment_status',
    'agree_income','work_days','ot_hour_1','ot_total_amount','allowances','net_income',
    'bank_account','bank_owner_name','bhxh_amount','bhyt_amount','bhtn_amount'];
  v_row jsonb;
  v_key text;
  v_cols text;
  v_sets text;
  v_count integer := 0;
begin
  if not public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','HR_MANAGER']) then
    raise exception 'Không đủ quyền cập nhật nhân sự' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows phải là mảng JSON' using errcode = '22023';
  end if;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(v_row) <> 'object' or not (v_row ? 'staff_code') then
      raise exception 'Mỗi dòng phải là đối tượng có staff_code' using errcode = '22023';
    end if;
    for v_key in select jsonb_object_keys(v_row) loop
      if v_key <> all (v_allowed) then
        raise exception 'Cột không được phép: %', v_key using errcode = '22023';
      end if;
    end loop;
    select string_agg(quote_ident(k), ', '),
           string_agg(quote_ident(k) || ' = excluded.' || quote_ident(k), ', ') filter (where k <> 'staff_code')
      into v_cols, v_sets
      from jsonb_object_keys(v_row) as k;
    execute format(
      'insert into public.staff (%1$s) select %1$s from jsonb_populate_record(null::public.staff, $1) '
      || 'on conflict (staff_code) do %2$s',
      v_cols, case when v_sets is null then 'nothing' else 'update set ' || v_sets end)
      using v_row;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.fn_upsert_staff(jsonb) from public, anon;
grant execute on function public.fn_upsert_staff(jsonb) to authenticated;
