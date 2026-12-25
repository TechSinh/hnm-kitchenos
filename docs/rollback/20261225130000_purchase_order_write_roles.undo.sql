drop policy if exists hnm_po_finance_insert on public.hnm_purchase_orders;
drop policy if exists hnm_po_finance_update on public.hnm_purchase_orders;
drop policy if exists hnm_po_items_finance_insert on public.hnm_po_items;
drop policy if exists p_manage_po on public.hnm_purchase_orders;
create policy p_manage_po on public.hnm_purchase_orders for all to authenticated
  using ((select auth.role()) = 'authenticated');
drop policy if exists deny_delete_po on public.hnm_purchase_orders;
create policy deny_delete_po on public.hnm_purchase_orders for delete to authenticated using (false);
