-- Siết 3 policy ghi mở của PR #8 (anh Sinh duyệt 3 danh sách vai trò 2026-12-15). Phần work_shifts/audit đã áp ở 20261215010000.
-- Danh sách vai trò do anh Sinh chốt: hnm_meal_samples UPDATE = ADMIN,MANAGER,QA,BEP; hnm_surveys UPDATE = ADMIN,MANAGER,QA;
-- supplier_debt_payments INSERT = ADMIN,MANAGER,FINANCE,KETOAN.
-- Không đụng: anon INSERT khảo sát công khai, INSERT hnm_meal_samples, supplier_payments, chấm công/tăng ca/quiz/hnm_handover_slips.
-- Frontend không UPDATE hai bảng đầu và không ghi bảng thứ ba trực tiếp (grep src). Mỗi bảng đã bọc to_regclass.

do $$
begin
  if to_regclass('public.supplier_debt_payments') is not null then
    drop policy if exists "Allow insert for auth" on public.supplier_debt_payments;
    drop policy if exists rbac_supplier_debt_payments_insert on public.supplier_debt_payments;
    create policy rbac_supplier_debt_payments_insert on public.supplier_debt_payments
      for insert to authenticated
      with check (public.has_any_role(array['ADMIN','MANAGER','FINANCE','KETOAN']));
  end if;

  if to_regclass('public.hnm_surveys') is not null then
    drop policy if exists "Allow auth update survey" on public.hnm_surveys;
    drop policy if exists rbac_hnm_surveys_update on public.hnm_surveys;
    create policy rbac_hnm_surveys_update on public.hnm_surveys
      for update to authenticated
      using (public.has_any_role(array['ADMIN','MANAGER','QA']))
      with check (public.has_any_role(array['ADMIN','MANAGER','QA']));
  end if;

  if to_regclass('public.hnm_meal_samples') is not null then
    drop policy if exists "Allow update hnm_meal_samples" on public.hnm_meal_samples;
    drop policy if exists rbac_hnm_meal_samples_update on public.hnm_meal_samples;
    create policy rbac_hnm_meal_samples_update on public.hnm_meal_samples
      for update to authenticated
      using (public.has_any_role(array['ADMIN','MANAGER','QA','BEP']))
      with check (public.has_any_role(array['ADMIN','MANAGER','QA','BEP']));
  end if;
end $$;
