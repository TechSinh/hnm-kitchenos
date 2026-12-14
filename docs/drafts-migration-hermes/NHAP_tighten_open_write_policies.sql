-- NHÁP (chưa có timestamp): CLI sẽ gán timestamp khi anh Sinh duyệt. Kèm file hoàn tác: NHAP_tighten_open_write_policies_ROLLBACK.sql
-- Căn cứ: truy vấn chỉ đọc pg_policies trên production (kbdiptqwriexfdmepofr) ngày 14/12/2026 17:35 (UTC+7).
-- Siết các policy ghi mở hoàn toàn (USING/WITH CHECK true) dành cho authenticated.
-- Căn cứ: kiểm tra production 14/12/2026 (pg_policies) + advisor bảo mật.
-- Dùng hàm public.has_any_role(text[]) đã có (20261128000001_unified_conflict_remediation.sql:38).
-- DANH SÁCH VAI TRÒ Ở TỪNG POLICY LÀ ĐỀ XUẤT, CHỜ ANH SINH QUYẾT (phân quyền là việc nghiệp vụ).
-- Idempotent: drop policy if exists + create; mọi bảng đều guard bằng to_regclass.
-- KHÔNG đụng: hnm_handover_slips, audit_logs, các INSERT tự phục vụ (chấm công, tăng ca, quiz, truy xuất)
--   vì cần xác nhận vai trò thao tác thật trước ([CẦN XÁC NHẬN], xem mô tả PR).

-- 1. Chi trả nhà cung cấp: chỉ vai trò tài chính được ghi (khớp rbac_supplier_payments_write).
do $$
begin
  if to_regclass('public.supplier_payments') is not null then
    -- Đã có rbac_supplier_payments_write (ALL, theo vai trò); policy INSERT true đang vô hiệu hóa nó.
    execute 'drop policy if exists "Allow authenticated insert" on public.supplier_payments';
  end if;

  if to_regclass('public.supplier_debt_payments') is not null then
    execute 'drop policy if exists "Allow insert for auth" on public.supplier_debt_payments';
    execute 'drop policy if exists rbac_supplier_debt_payments_insert on public.supplier_debt_payments';
    execute $p$
      create policy rbac_supplier_debt_payments_insert on public.supplier_debt_payments
        for insert to authenticated
        with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']))
    $p$;
  end if;
end $$;

-- 2. Khảo sát: chỉ quản lý/QA được sửa (khớp rbac_hnm_surveys_delete). Anon INSERT giữ nguyên.
do $$
begin
  if to_regclass('public.hnm_surveys') is not null then
    execute 'drop policy if exists "Allow auth update survey" on public.hnm_surveys';
    execute 'drop policy if exists rbac_hnm_surveys_update on public.hnm_surveys';
    execute $p$
      create policy rbac_hnm_surveys_update on public.hnm_surveys
        for update to authenticated
        using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','QA']))
        with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','QA']))
    $p$;
  end if;
end $$;

-- 3. Mẫu lưu suất ăn (hồ sơ ATTP): chỉ QA/bếp/quản lý được UPDATE. Đọc và INSERT giữ nguyên.
do $$
begin
  if to_regclass('public.hnm_meal_samples') is not null then
    execute 'drop policy if exists "Allow update hnm_meal_samples" on public.hnm_meal_samples';
    execute 'drop policy if exists rbac_hnm_meal_samples_update on public.hnm_meal_samples';
    execute $p$
      create policy rbac_hnm_meal_samples_update on public.hnm_meal_samples
        for update to authenticated
        using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','QA','CHEF','BEP']))
        with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','QA','CHEF','BEP']))
    $p$;
  end if;
end $$;

-- 4. work_shifts: hai policy INSERT true trùng nhau, bỏ bản trùng (hành vi không đổi).
do $$
begin
  if to_regclass('public.work_shifts') is not null then
    execute 'drop policy if exists "Allow insert shifts" on public.work_shifts';
  end if;
end $$;

-- 5. Nhật ký: ai ghi cũng được, nhưng không được ghi thay người khác.
--    Cho phép cột người ghi để trống (trigger hệ thống) hoặc bằng chính auth.uid().
do $$
begin
  if to_regclass('public.audit_logs') is not null then
    execute 'drop policy if exists "Allow insert for authenticated" on public.audit_logs';
    execute 'drop policy if exists audit_logs_insert_self on public.audit_logs';
    execute $p$
      create policy audit_logs_insert_self on public.audit_logs
        for insert to authenticated
        with check (user_id is null or user_id = (select auth.uid()))
    $p$;
  end if;

  if to_regclass('public.hnm_audit_logs') is not null then
    execute 'drop policy if exists rbac_hnm_audit_logs_insert on public.hnm_audit_logs';
    execute 'drop policy if exists hnm_audit_logs_insert_self on public.hnm_audit_logs';
    execute $p$
      create policy hnm_audit_logs_insert_self on public.hnm_audit_logs
        for insert to authenticated
        with check (performed_by is null or performed_by = (select auth.uid()))
    $p$;
  end if;

  if to_regclass('public.hnm_traceability_log') is not null then
    execute 'drop policy if exists hnm_trace_log_write on public.hnm_traceability_log';
    execute 'drop policy if exists hnm_trace_log_insert_self on public.hnm_traceability_log';
    execute $p$
      create policy hnm_trace_log_insert_self on public.hnm_traceability_log
        for insert to authenticated
        with check (actor_id is null or actor_id = (select auth.uid()))
    $p$;
  end if;
end $$;
-- Chấm công / tăng ca / quiz dùng employee_id dạng mã (varchar), không phải auth.uid():
-- chưa có cách ràng buộc an toàn, giữ nguyên [CẦN XÁC NHẬN cách ánh xạ user -> employee_id].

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
