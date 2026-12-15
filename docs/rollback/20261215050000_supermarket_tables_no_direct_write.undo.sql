-- HOÀN TÁC 20261215050000 (không chạy tự động). Đặt lại policy ALL và quyền ghi như trước.
-- Nếu dùng: chép vào migration mới có timestamp lớn hơn.
grant insert, update, delete, truncate on public.hnm_supermarket_transactions to authenticated;
grant insert, update, delete, truncate on public.hnm_supermarket_items to authenticated;

create policy rbac_supermarket_tx_write on public.hnm_supermarket_transactions
  for all to authenticated
  using (has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER','THUNGAN','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']))
  with check (has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER','THUNGAN','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']));

create policy rbac_supermarket_items_write on public.hnm_supermarket_items
  for all to authenticated
  using (has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER','THUNGAN','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']))
  with check (has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CASHIER','THUNGAN','WAREHOUSE','KHO','FINANCE','KETOAN','ACCOUNTANT']));
