-- Rút từ PR #8 (bản nháp Hermes), chỉ phần KHÔNG đổi quyền ai: mục 4 và 6. Căn cứ: LEDGER T-0084 (đọc pg_policies production 2026-12-14).
--   Mục 4: bỏ policy INSERT true trùng ở work_shifts, chỉ khi còn policy INSERT khác.
--   Mục 6: trigger chỉ ghi nhật ký mỗi lần sửa hnm_handover_slips; lỗi ghi nhật ký không bao giờ chặn nghiệp vụ.
-- Idempotent. Hoàn tác: docs/rollback/20261215010000_dedupe_work_shifts_audit_handover.undo.sql
-- Test: supabase/tests/audit-handover-pglite.mjs

-- 4. work_shifts: hai policy INSERT true trùng nhau, bỏ bản trùng (hành vi không đổi).
do $$
begin
  -- Chỉ bỏ khi còn một policy INSERT khác: nếu không, work_shifts sẽ mất quyền chèn hoàn toàn.
  if to_regclass('public.work_shifts') is not null
     and exists (select 1 from pg_policies
                  where schemaname = 'public' and tablename = 'work_shifts' and cmd = 'INSERT'
                    and policyname <> 'Allow insert shifts') then
    execute 'drop policy if exists "Allow insert shifts" on public.work_shifts';
  end if;
end $$;

-- 6. Phiếu bàn giao: bước 1 chỉ GHI NHẬT KÝ mỗi lần sửa, KHÔNG đổi quyền, không bao giờ chặn giao suất ăn.
--    Sau 1-2 tuần xem nhật ký rồi mới gộp 5 policy mở thành 1 policy theo vai trò thật.
create or replace function public.fn_audit_handover_slip_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  begin
    insert into public.hnm_audit_logs(action, table_name, record_id, performed_by)
    values ('UPDATE', 'hnm_handover_slips', (to_jsonb(new)->>'id')::uuid, auth.uid());
  exception when others then
    null; -- lỗi ghi nhật ký không bao giờ được chặn nghiệp vụ
  end;
  return new;
end;
$$;

revoke all on function public.fn_audit_handover_slip_update() from public, anon;

do $$
begin
  if to_regclass('public.hnm_handover_slips') is not null then
    execute 'drop trigger if exists trg_audit_handover_slip_update on public.hnm_handover_slips';
    execute 'create trigger trg_audit_handover_slip_update after update on public.hnm_handover_slips
             for each row execute function public.fn_audit_handover_slip_update()';
  end if;
end $$;
