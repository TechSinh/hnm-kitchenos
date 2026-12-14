-- HOÀN TÁC cho NHAP_tighten_open_write_policies.sql: khôi phục đúng các policy như đã đọc trên production 14/12/2026.
-- Idempotent. Lưu ý: hoàn tác = mở lại quyền ghi cho mọi tài khoản đăng nhập.

do $$
begin
  if to_regclass('public.supplier_payments') is not null then
    execute 'drop policy if exists "Allow authenticated insert" on public.supplier_payments';
    execute 'create policy "Allow authenticated insert" on public.supplier_payments for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.supplier_debt_payments') is not null then
    execute 'drop policy if exists rbac_supplier_debt_payments_insert on public.supplier_debt_payments';
    execute 'drop policy if exists "Allow insert for auth" on public.supplier_debt_payments';
    execute 'create policy "Allow insert for auth" on public.supplier_debt_payments for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.hnm_surveys') is not null then
    execute 'drop policy if exists rbac_hnm_surveys_update on public.hnm_surveys';
    execute 'drop policy if exists "Allow auth update survey" on public.hnm_surveys';
    execute 'create policy "Allow auth update survey" on public.hnm_surveys for update to authenticated using (true) with check (true)';
  end if;

  if to_regclass('public.hnm_meal_samples') is not null then
    execute 'drop policy if exists rbac_hnm_meal_samples_update on public.hnm_meal_samples';
    execute 'drop policy if exists "Allow update hnm_meal_samples" on public.hnm_meal_samples';
    execute 'create policy "Allow update hnm_meal_samples" on public.hnm_meal_samples for update to authenticated using (true) with check (true)';
  end if;

  if to_regclass('public.work_shifts') is not null then
    execute 'drop policy if exists "Allow insert shifts" on public.work_shifts';
    execute 'create policy "Allow insert shifts" on public.work_shifts for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.audit_logs') is not null then
    execute 'drop policy if exists audit_logs_insert_self on public.audit_logs';
    execute 'drop policy if exists "Allow insert for authenticated" on public.audit_logs';
    execute 'create policy "Allow insert for authenticated" on public.audit_logs for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.hnm_audit_logs') is not null then
    execute 'drop policy if exists hnm_audit_logs_insert_self on public.hnm_audit_logs';
    execute 'drop policy if exists rbac_hnm_audit_logs_insert on public.hnm_audit_logs';
    execute 'create policy rbac_hnm_audit_logs_insert on public.hnm_audit_logs for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.hnm_traceability_log') is not null then
    execute 'drop policy if exists hnm_trace_log_insert_self on public.hnm_traceability_log';
    execute 'drop policy if exists hnm_trace_log_write on public.hnm_traceability_log';
    execute 'create policy hnm_trace_log_write on public.hnm_traceability_log for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.hnm_handover_slips') is not null then
    execute 'drop trigger if exists trg_audit_handover_slip_update on public.hnm_handover_slips';
  end if;
end $$;

drop function if exists public.fn_audit_handover_slip_update();
