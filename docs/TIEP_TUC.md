# TIẾP TỤC (cập nhật 2026-12-16, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- T-0173/T-0174 (trước phiên này): mẫu BOM Excel; phát hiện BOM nhập Excel (hệ `hnm_*`) không tới được xuất kho FEFO mẻ bệnh lý (hệ `dishes`/`ingredients`).
- T-0175 (commit `47acefca`, `a40361bd`, `84e94619`): anh chọn phương án 1. Migration `20261216130000_therapeutic_export_on_hnm_stock.sql` (+ undo trong `docs/rollback/`): mẻ bệnh lý đọc BOM duyệt ở `hnm_bom_versions/hnm_dish_bom`, trừ tồn `hnm_inventory_batches` qua lõi `fn_issue_ingredient_batch_core`, kho cố định `B1`. ĐÃ ÁP production theo `áp prod 20261216130000` sau `/kiem-migration` (AN TOÀN); `node scripts/dbread.mjs`: `schema_migrations` max = 20261216130000 (kiểm lại hôm nay), hàm lõi anon/authenticated không execute.
- Review cá vàng (110000, 120000, 130000), chỉ đọc: LỖI NGHIÊM TRỌNG: màn Nhập kho ghi lô vào kho theo `storage_type` của nguyên liệu (`fn_internal_receive_hnm_batch`), không lô nào vào `B1` nên mẻ bệnh lý luôn báo thiếu tồn. Lỗi vừa/nhẹ: gia vị <0,4 g/suất làm tròn về 0 chặn cả mẻ; đơn vị gõ sai (`Qủa`, `cai`) không khớp BOM; kiosk bàn giao (110000) không kiểm trạng thái y lệnh; nhiệt độ sai bị nuốt im lặng.
- T-0176 (commit `0500f4fc`): anh chọn phương án 1 của review. Migration `20261216140000_therapeutic_export_any_warehouse.sql` (+ undo): lõi FEFO thêm `p_any_warehouse`, mẻ bệnh lý lấy lô ở mọi kho theo hạn dùng. Local: `node scripts/test-therapeutic-hnm-export-local.mjs` ĐẠT (2 nguyên liệu 2 kho), ĐỎ khi áp undo; hồi quy 2 test idempotency đạt; `npm run check:migrations` đạt; `npm run qa:fast` 5/5 XANH.
- T-0177 (commit `710bda9e`, phiên khác): `/kiem-migration 20261216140000` ghi vào LEDGER; nhánh đã push, khớp `origin`.

## ĐANG DỞ
- Không có file dở, cây làm việc sạch. Anh đã bảo dừng việc ở CLI để chuyển sang Claude chat.

## BƯỚC TIẾP
- Áp `20261216140000` lên production khi anh gõ `áp prod 20261216140000` (docs/LEDGER.md:249 nói cần backup MỚI trước: `C:\HNM_Backups\2026-12-16` lúc 17:29 đã cũ). Một file: `npx supabase db query --remote --yes -f ...` + `migration repair --remote --yes --status applied 20261216140000`, rồi `dbread` kiểm.

## CHƯA XÁC MINH
- Production vẫn ở 130000 (`schema_migrations` max = 20261216130000): mẻ bệnh lý sẽ báo thiếu tồn cho đến khi áp 140000.
- Hàm bệnh lý chưa chạy thật trên production (chưa có BOM duyệt, y lệnh, tồn lô); màn bệnh lý chưa bấm thử.
- Dòng "TẠM DỪNG" em ghi vào `docs/CHO_ANH.md` không còn trong file (không rõ phiên nào ghi đè); chưa chạy `/review-ca-vang` lại sau T-0176.
- Từ trước: `Hầm B1` lỗi mã hoá trong 3 hàm production; `fn_create_dish_bom` local ghi bảng cũ; backup 16/12 chưa mã hoá.

## ANH PHẢI LÀM
1. Quyết định có sửa nhóm lỗi vừa/nhẹ ở trên không, và nhóm nào trước.
2. Backup mới trước khi áp: `powershell -ExecutionPolicy Bypass -File scripts\backup-prod.ps1 -SkipZip` (xong khi thoát không lỗi).
3. Khi sẵn sàng gõ `áp prod 20261216140000`.
4. Nạp BOM (mẫu `docs/mau/MAU_DINH_LUONG_BENH_LY.xlsx`, kiểm `node scripts/check-bom-file.mjs <file>`) và tồn đầu kỳ qua màn Nhập kho.
