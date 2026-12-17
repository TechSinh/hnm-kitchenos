# TIẾP TỤC (cập nhật 2026-12-17, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- T-0187 (`c0abd092`, `4398f0a6`): migration `20261217100000_spice_stock_unit_gram.sql` (+ undo, test `scripts/test-spice-gram-unit-local.mjs`): gia vị tính Kg đổi sang `g` (28 dòng trên production, 0 tồn/lô). `/kiem-migration`: an toàn.
- T-0188 (`37db6729`): rà giao diện, phát hiện phiếu yêu cầu bếp (đơn vị `kg`) lệch với kho tính `g`.
- T-0189 (`ddc1e79c`, `ef4ad37a`): migration `20261217110000_requisition_alloc_kg_g_units.sql` (+ undo, test `scripts/test-requisition-unit-convert-local.mjs`): `fn_allocate_requisitions` quy đổi kg<->g; giao diện `src/lib/unitConvert.js` + 4 chỗ trong `WarehouseAccountingHub.jsx`. `/kiem-migration`: an toàn.
- Lệnh đã chạy đạt: test hai migration trên (ĐỎ khi chưa vá và khi áp undo), `npx vitest run src/lib/unitConvert.test.js` 3/3, `npm run typecheck`, `npm run lint-critical`, `npm run check:migrations`, `npm run qa:fast` 5/5 XANH (sau T-0189).
- Production vẫn ở version 20261216150000. Chưa áp migration nào trong phiên này.

## ĐANG DỞ
- Không có file dở; cây làm việc sạch trước khi ghi file này.

## BƯỚC TIẾP
- Nếu anh gõ `áp prod 20261216160000`: backup mới -> áp một file -> `migration repair` -> `node scripts/dbread.mjs` kiểm -> ghi LEDGER; lặp theo thứ tự `20261217090000`, `20261217100000`, `20261217110000` (mỗi lần một file).
- Nếu chưa: đọc nốt màn nhập kho và kiosk gọi nguyên liệu (`src/features/kitchen/IngredientOrderMobileStandalone.jsx`) xem chỗ nào giả định gia vị tính Kg; hoặc việc non-prod kế trong `docs/ROADMAP_VAN_HANH.md:49` (P5).

## CHƯA XÁC MINH
- Chưa bấm thử màn kho (`WarehouseAccountingHub`) và màn nhập định mức trên trình duyệt.
- Bản backup trong ngày `C:\HNM_Backups\2026-12-17-truoc-090000` có file nhưng chưa đối chiếu MANIFEST; chưa rõ production có ghi sau 09:00 không.
- PO từ phần thiếu (`order_more_qty`) giờ tính theo g, chưa kiểm màn PO. `DishBomManager.tsx:85` vẫn mặc định `kg` cho nguyên liệu mới (form không có trường nhóm).
- 4 lỗi review còn lại (T-0176: nhiệt độ sai bị nuốt, kiosk bàn giao không kiểm trạng thái y lệnh, meal_session rỗng, đơn vị gõ sai) chưa quyết, xem `docs/CHO_ANH.md`. P1a (script xoá dữ liệu thử) chờ anh chốt phạm vi; lịch backup `scripts/install-backup-schedule.ps1` chờ anh cho cài.

## ANH PHẢI LÀM
1. Muốn áp production: gõ lần lượt `áp prod 20261216160000`, `áp prod 20261217090000`, `áp prod 20261217100000`, `áp prod 20261217110000` (mỗi lần một file; cho phép em chạy `scripts/backup-prod.ps1 -SkipZip -Date <ngày>-truoc-<giờ>` trước).
2. Nói cách phân biệt `RM/AC` với `FB/RT/MD` trong `hnm_ingredients`.
3. Quyết cho lịch backup: cài bằng `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1 -Install` (dán vào PowerShell) hoặc nâng gói Supabase.
4. Bếp trưởng: chốt Q3 (nhãn `TĐ1..4`, `DD03-TĐ1..7`, `Sheet1`) và Q5 (13 dòng `DOI_CHIEU`).
