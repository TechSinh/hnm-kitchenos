-- Đã chạy 1 lần trên production 2026-12-14 theo yêu cầu người dùng ("xóa toàn bộ dữ liệu giao dịch, giữ danh mục").
-- KHÔNG phải migration (không đổi schema) và KHÔNG chạy lại. Giữ để truy vết.
-- Sao lưu trước khi xóa: schema zz_mock_backup_20261214 (13 bảng, RLS bật, không policy, revoke anon/authenticated).
-- Khôi phục 1 bảng: insert into public.<bảng> select * from zz_mock_backup_20261214.<bảng>;
-- Xóa bản sao lưu khi chắc chắn không cần: drop schema zz_mock_backup_20261214 cascade;
begin;
alter table public.hnm_therapeutic_orders disable trigger protect_delivered_therapeutic_order; -- chặn xóa y lệnh gắn mẻ CANCELLED; không có y lệnh Delivered nào
delete from public.hnm_stock_receipt_items;
delete from public.hnm_stock_receipts;
delete from public.hnm_inventory_batches;
delete from public.hnm_po_items;
delete from public.hnm_purchase_order_items;
delete from public.purchase_orders;
delete from public.hnm_purchase_orders;
delete from public.hnm_meal_adjustments;
delete from public.hnm_ingredient_requisitions;
delete from public.sales_transactions;
delete from public.hnm_therapeutic_orders;
delete from public.production_batches;
delete from public.hnm_batches;
alter table public.hnm_therapeutic_orders enable trigger protect_delivered_therapeutic_order;
commit;
