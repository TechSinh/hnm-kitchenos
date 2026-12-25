-- Hoàn tác 20261225120000: trả lại 6 policy cũ (mọi tài khoản đăng nhập ghi) và quyền gọi 3 hàm.
begin;
drop policy if exists handover_slips_read on public.hnm_handover_slips;
drop policy if exists handover_slips_insert on public.hnm_handover_slips;
drop policy if exists handover_slips_update on public.hnm_handover_slips;
drop policy if exists handover_slips_delete on public.hnm_handover_slips;
create policy allow_read_handover_slips_for_kiosk on public.hnm_handover_slips for select to authenticated using (true);
create policy allow_update_handover_slips_for_kiosk on public.hnm_handover_slips for update to authenticated using (true) with check (true);
create policy allow_write_handover_slips_for_kiosk on public.hnm_handover_slips for insert to authenticated with check (true);
create policy auth_all_hnm_handover_slips on public.hnm_handover_slips for all to authenticated
  using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);
create policy p_read_handover_slips on public.hnm_handover_slips for select to authenticated using ((select auth.role()) = 'authenticated');
create policy p_write_handover_slips on public.hnm_handover_slips for all to authenticated using ((select auth.role()) = 'authenticated');

do $$
declare f text;
begin
  foreach f in array array[
    'public.confirm_ward_handover(uuid[],date,text,text,text,integer,integer,text,text,text,text)',
    'public.verify_and_confirm_ward_handover(date,text,text,text,text,text,integer,integer,numeric,text)'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
  if to_regprocedure('public.fn_verify_and_confirm_ward_handover_core(uuid,text,text,text,text,text)') is not null then
    drop function public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text);
    alter function public.fn_verify_and_confirm_ward_handover_core(uuid,text,text,text,text,text)
      rename to fn_verify_and_confirm_ward_handover;
    grant execute on function public.fn_verify_and_confirm_ward_handover(uuid,text,text,text,text,text) to authenticated;
  end if;
end $$;
commit;
