-- Bỏ policy "mọi tài khoản đăng nhập" trên đơn mua hàng; quyền còn lại theo các policy vai đã có.
-- FINANCE được thêm quyền tạo (khớp quy tắc trên app: ADMIN/FINANCE phát hành PO).
drop policy if exists p_manage_po on public.hnm_purchase_orders;
-- deny_delete_po là permissive USING(false): không chặn được gì, bỏ cho khỏi hiểu nhầm.
drop policy if exists deny_delete_po on public.hnm_purchase_orders;

drop policy if exists hnm_po_finance_insert on public.hnm_purchase_orders;
create policy hnm_po_finance_insert on public.hnm_purchase_orders for insert to authenticated
  with check (public.get_user_role((select auth.uid())) = 'FINANCE');
drop policy if exists hnm_po_finance_update on public.hnm_purchase_orders;
create policy hnm_po_finance_update on public.hnm_purchase_orders for update to authenticated
  using (public.get_user_role((select auth.uid())) = 'FINANCE')
  with check (public.get_user_role((select auth.uid())) = 'FINANCE');
drop policy if exists hnm_po_items_finance_insert on public.hnm_po_items;
create policy hnm_po_items_finance_insert on public.hnm_po_items for insert to authenticated
  with check (public.get_user_role((select auth.uid())) = 'FINANCE');
