-- ⚠️ SCRIPT THỦ CÔNG — KHÔNG PHẢI MIGRATION (nằm ngoài supabase/migrations nên `supabase db push` không chạy nó).
-- XOÁ VẬT LÝ dữ liệu THỬ nhóm A (PO, kho/lô, suất ăn - giao nhận - hóa đơn viện, căng tin/POS). Soạn ngày 2026-12-16 (T-0160).
-- CHƯA áp production. Điều kiện bắt buộc trước khi chạy trên production (docs/ROADMAP_VAN_HANH.md, P0):
--   (1) đã backup + thử khôi phục thành công (scripts/restore-check-local.mjs);
--   (2) anh Sinh duyệt DANH SÁCH BẢNG dưới đây (docs/XOA_DU_LIEU_THU.md) và gõ "áp prod" cho đúng file này;
--   (3) chạy TRƯỚC khi nhập dữ liệu gốc thật.
-- Khác script cũ 20261130000009: một giao dịch duy nhất, KHÔNG nuốt lỗi (lỗi bất kỳ thì ROLLBACK, không xoá dở dang),
-- KHÔNG xoá nhật ký ATTP/CCP, audit, kế toán kỳ, nhân sự, tài liệu (nhóm B: chờ anh quyết), KHÔNG dùng CASCADE
-- (nếu có bảng ngoài danh sách tham chiếu tới bảng trong danh sách thì TRUNCATE báo lỗi và dừng, không lan sang bảng giữ lại).
-- Hoàn tác: không có (xoá vật lý). Cách duy nhất là khôi phục từ backup.
BEGIN;

TRUNCATE TABLE
  -- 1. PO & đặt hàng nguyên vật liệu
  public.hnm_po_items,
  public.hnm_purchase_order_items,
  -- public.hnm_purchase_orders: KHÔNG xoá mặc định (2 dòng trong bản backup 2026-12-15) vì bảng lưu trữ cũ public.zz_archived_hnm_purchase_order_items_20261116
  -- còn khoá ngoại trỏ vào. Muốn xoá thì anh duyệt thêm việc xoá cả bảng lưu trữ đó rồi mới thêm hai bảng này vào danh sách.
  public.hnm_ingredient_requisitions,
  -- 2. Lô hàng, xuất/nhập kho, FEFO
  public.fefo_export_allocations,
  public.fefo_export_requests,
  public.hnm_batch_ingredients,
  public.hnm_batch_movements,
  public.hnm_batches,
  public.hnm_inventory_batches,
  public.hnm_inventory_transactions,
  -- 3. Suất ăn, giao nhận, hóa đơn & thanh toán viện
  public.hnm_delivery_batch_lines,
  public.hnm_delivery_batches,
  public.hnm_delivery_couriers,
  public.hnm_handover_slips,
  public.hnm_meal_distributions,
  public.hnm_meal_adjustments,
  public.hnm_meal_samples,
  public.hnm_leftover_meals,
  public.hnm_distribution_history,
  public.hnm_distribution_logs,
  public.hnm_hospital_invoice_items,
  public.hnm_hospital_invoices,
  public.hnm_hospital_payments,
  -- 4. Căng tin & POS
  public.hnm_canteen_pos_reconciliations,
  public.hnm_canteen_shifts,
  public.hnm_canteen_milestones,
  -- 5. Bảng bắt buộc đi kèm vì khoá ngoại trỏ vào nhóm trên (không có chúng thì TRUNCATE báo lỗi). supplier_payables = công nợ NCC: anh duyệt riêng
  public.hnm_production_inputs,
  public.hnm_stock_issue_items,
  public.hnm_stock_issues,
  public.hnm_stocktake_lines,
  public.supplier_payables;

COMMIT;
