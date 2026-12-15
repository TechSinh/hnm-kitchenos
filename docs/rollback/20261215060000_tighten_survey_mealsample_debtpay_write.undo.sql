-- HOÀN TÁC 20261215060000 (không chạy tự động): mở lại 3 policy như đã đọc trên production 2026-12-15.
-- Nếu dùng: chép vào migration mới có timestamp lớn hơn. Hoàn tác = mọi tài khoản đăng nhập lại ghi được.
do $$
begin
  if to_regclass('public.supplier_debt_payments') is not null then
    drop policy if exists rbac_supplier_debt_payments_insert on public.supplier_debt_payments;
    drop policy if exists "Allow insert for auth" on public.supplier_debt_payments;
    create policy "Allow insert for auth" on public.supplier_debt_payments for insert to authenticated with check (true);
  end if;
  if to_regclass('public.hnm_surveys') is not null then
    drop policy if exists rbac_hnm_surveys_update on public.hnm_surveys;
    drop policy if exists "Allow auth update survey" on public.hnm_surveys;
    create policy "Allow auth update survey" on public.hnm_surveys for update to authenticated using (true) with check (true);
  end if;
  if to_regclass('public.hnm_meal_samples') is not null then
    drop policy if exists rbac_hnm_meal_samples_update on public.hnm_meal_samples;
    drop policy if exists "Allow update hnm_meal_samples" on public.hnm_meal_samples;
    create policy "Allow update hnm_meal_samples" on public.hnm_meal_samples for update to authenticated using (true) with check (true);
  end if;
end $$;
