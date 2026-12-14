-- T-0017 (phần dữ liệu, tách riêng để apply sau): dọn 9 lô dữ liệu thử của 9 mã BGV. File viết 2026-12-13, CHƯA apply production.
--
-- Người dùng xác nhận 2026-12-13: 9 mã BGV001/006/010/012/014/016/018/020/091 là dữ liệu thử. Production 2026-12-13:
-- mỗi mã có đúng 1 lô trong hnm_inventory_batches (mã lô BAT-202612-002..009 và BAT-TEST-001, tổng 540) nhưng tồn tổng
-- hnm_ingredients.stock_quantity = 0 nên lệch. Không có phiếu xuất (hnm_stock_issue_items 0 dòng) và không có phiếu
-- kiểm kê, nên không vướng khoá ngoại. Lô thứ 10 (BVD094, LOT-261204-F5DFEA, 2,00) khớp tồn tổng nên GIỮ NGUYÊN.
--
-- Chỉ xoá lô khớp CẢ mã nguyên liệu LẪN mã lô trong danh sách, và chỉ khi chưa được phiếu xuất/phiếu kiểm kê tham chiếu.
-- Không đụng tồn tổng (đã là 0). Chạy lặp được (lần hai không còn gì để xoá). Hoàn tác: dữ liệu thử, không cần;
-- nếu cần khôi phục thì lấy từ sao lưu trước khi apply.

do $$
begin
  if to_regclass('public.hnm_inventory_batches') is null then
    return;
  end if;

  delete from public.hnm_inventory_batches b
  where (b.ingredient_id, b.batch_code) in (
      ('BGV001', 'BAT-202612-002'),
      ('BGV006', 'BAT-202612-003'),
      ('BGV010', 'BAT-202612-004'),
      ('BGV012', 'BAT-202612-005'),
      ('BGV014', 'BAT-202612-006'),
      ('BGV016', 'BAT-202612-007'),
      ('BGV018', 'BAT-202612-008'),
      ('BGV020', 'BAT-202612-009'),
      ('BGV091', 'BAT-TEST-001')
    )
    and not exists (select 1 from public.hnm_stock_issue_items i where i.batch_id = b.id)
    and not exists (select 1 from public.hnm_stocktake_lines l where l.batch_id = b.id);
end $$;
