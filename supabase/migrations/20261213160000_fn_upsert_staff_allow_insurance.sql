-- Cho fn_upsert_staff nhận thêm cột `insurance` (tổng BHXH+BHYT+BHTN, numeric, đã có trong public.staff).
-- Màn đồng bộ bảo hiểm (SyncExternalData) trước đây gửi `insurance_amount` — cột không tồn tại — nên
-- luôn lỗi; mã client đã đổi sang `insurance`. Chỉ thêm 1 cột vào danh sách cho phép, phần còn lại
-- giữ nguyên bản 20261213150000. Không đổi quyền cột: `insurance` vẫn không đọc được bằng SELECT trực tiếp.
-- Hoàn tác: chạy lại thân hàm của 20261213150000 (không có 'insurance').

create or replace function public.fn_upsert_staff(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_allowed constant text[] := array['staff_code','full_name','position','status','payment_status',
    'agree_income','work_days','ot_hour_1','ot_total_amount','allowances','net_income',
    'bank_account','bank_owner_name','bhxh_amount','bhyt_amount','bhtn_amount','insurance'];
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
