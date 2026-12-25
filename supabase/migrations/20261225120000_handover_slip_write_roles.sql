-- T-0205: chỉ ADMIN, quản lý, bếp, giao hàng, QA được tạo/sửa biên bản bàn giao (anh Sinh duyệt 2026-12-25). Hoàn tác: docs/rollback/20261225120000_handover_slip_write_roles.undo.sql
-- Đọc giữ nguyên (mọi tài khoản đăng nhập). Xoá: chỉ ADMIN/quản lý. RPC kiosk và RPC đòi PIN ca không đổi.
begin;

drop policy if exists allow_read_handover_slips_for_kiosk on public.hnm_handover_slips;
drop policy if exists allow_update_handover_slips_for_kiosk on public.hnm_handover_slips;
drop policy if exists allow_write_handover_slips_for_kiosk on public.hnm_handover_slips;
drop policy if exists auth_all_hnm_handover_slips on public.hnm_handover_slips;
drop policy if exists p_read_handover_slips on public.hnm_handover_slips;
drop policy if exists p_write_handover_slips on public.hnm_handover_slips;
drop policy if exists handover_slips_read on public.hnm_handover_slips;
drop policy if exists handover_slips_insert on public.hnm_handover_slips;
drop policy if exists handover_slips_update on public.hnm_handover_slips;
drop policy if exists handover_slips_delete on public.hnm_handover_slips;
alter table public.hnm_handover_slips enable row level security;

create policy handover_slips_read on public.hnm_handover_slips for select to authenticated using (true);
create policy handover_slips_insert on public.hnm_handover_slips for insert to authenticated
  with check (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHEF','BEP','COURIER','QA']));
create policy handover_slips_update on public.hnm_handover_slips for update to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHEF','BEP','COURIER','QA']))
  with check (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHEF','BEP','COURIER','QA']));
create policy handover_slips_delete on public.hnm_handover_slips for delete to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER']));

-- Hàm security definer bỏ qua RLS. Hai hàm app không gọi: thu quyền.
do $$
declare f text;
begin
  foreach f in array array[
    'public.confirm_ward_handover(uuid[],date,text,text,text,integer,integer,text,text,text,text)',
    'public.verify_and_confirm_ward_handover(date,text,text,text,text,text,integer,integer,numeric,text)'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke execute on function %s from public, anon, authenticated', f);
    end if;
  end loop;

  -- Hàm ký biên bản app đang gọi: giữ nguyên thân (đổi tên thành _core), bọc thêm kiểm vai.
  if to_regprocedure('public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text)') is not null
     and to_regprocedure('public.fn_verify_and_confirm_ward_handover_core(uuid,text,text,text,text,text)') is null then
    alter function public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text)
      rename to fn_verify_and_confirm_ward_handover_core;
    revoke execute on function public.fn_verify_and_confirm_ward_handover_core(uuid,text,text,text,text,text)
      from public, anon, authenticated;
    execute $f$
      create function public.fn_verify_and_confirm_ward_handover(
        p_slip_id uuid, p_nurse_name text, p_signature_url text,
        p_signature_hash text, p_device_token text, p_overdue_reason text default null
      ) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $body$
      begin
        if not coalesce(public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHEF','BEP','COURIER','QA']), false) then
          raise exception 'FORBIDDEN_HANDOVER_ROLE' using errcode = '42501';
        end if;
        return public.fn_verify_and_confirm_ward_handover_core(
          p_slip_id, p_nurse_name, p_signature_url, p_signature_hash, p_device_token, p_overdue_reason);
      end $body$
    $f$;
    revoke execute on function public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text) from public, anon;
    grant execute on function public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text) to authenticated, service_role;
  end if;
end $$;

commit;
