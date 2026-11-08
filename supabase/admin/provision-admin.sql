-- Chạy bằng psql với kết nối quản trị tin cậy sau khi tạo và xác minh tài khoản Supabase Auth:
-- psql -v ON_ERROR_STOP=1 -v admin_user_id=<UUID-tai-khoan> -f supabase/admin/provision-admin.sql
-- Script không tạo mật khẩu, không mở khóa các chức năng hoặc đường ghi chưa triển khai.
begin;
select set_config('hnm.provision_admin_id', :'admin_user_id', true);

do $$
declare
  target_id uuid;
begin
  target_id := current_setting('hnm.provision_admin_id')::uuid;
  if not exists (
    select 1 from auth.users
    where id = target_id and email_confirmed_at is not null
      and deleted_at is null and (banned_until is null or banned_until <= clock_timestamp())
  ) then
    raise exception 'Tài khoản Auth không tồn tại, chưa xác minh email, đã xóa hoặc đang bị khóa';
  end if;

  insert into public.user_roles(id, role) values (target_id, 'ADMIN')
  on conflict (id) do update set role = excluded.role, updated_at = clock_timestamp();

  insert into public.hnm_supplier_price_positions(user_id, position_code)
    values (target_id, 'TQL_DU_AN')
  on conflict (user_id) do update set position_code = excluded.position_code, assigned_at = clock_timestamp();
end $$;
commit;
