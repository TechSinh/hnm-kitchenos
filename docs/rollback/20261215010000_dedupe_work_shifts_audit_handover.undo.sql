-- HOÀN TÁC cho NHAP_tighten_open_write_policies_safe_subset.sql (20261215010000). Idempotent.
do $$
begin
  if to_regclass('public.work_shifts') is not null then
    execute 'drop policy if exists "Allow insert shifts" on public.work_shifts';
    execute 'create policy "Allow insert shifts" on public.work_shifts for insert to authenticated with check (true)';
  end if;

  if to_regclass('public.hnm_handover_slips') is not null then
    execute 'drop trigger if exists trg_audit_handover_slip_update on public.hnm_handover_slips';
  end if;
end $$;

drop function if exists public.fn_audit_handover_slip_update();
