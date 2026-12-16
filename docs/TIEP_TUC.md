# TIẾP TỤC (cập nhật 2026-12-16, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- T-0178 (`25065a34`): áp `20261216140000` (mẻ bệnh lý lấy lô mọi kho) lên production sau backup `C:\HNM_Backups\2026-12-16-truoc-140000` (216/216 bảng); `dbread` kiểm đạt.
- T-0179 (`c3e29fe9`): `docs/KE_HOACH_NHAP_DINH_MUC.md` (thiết kế nhập định mức Excel). 2 file V5 CÓ trên máy: `C:\Users\ANH SINH RAU\tmp\ANH DONG - SAP XEP\10_CLAUDE\`. Đếm: 119 tên NVL, khớp 87, không khớp 32, 10 tên khớp nhiều mã; `CAN_THU` 0 lần cân thật.
- T-0180/T-0181 (`a44db5c5`, `ffc8a217`): migration `20261216150000_recipe_norms_import_schema.sql` (cột giá/cân lúc nào, bảng `hnm_yield_weighings`, view `hnm_yield_summary`, bảng `hnm_menu_weekday_pattern`). ĐÃ ÁP production theo "áp prod 20261216150000" sau backup `2026-12-16-truoc-150000`; `dbread`: version max 20261216150000, RLS/quyền đạt.
- T-0182 (`3cb94c0b`): migration `20261216160000_fn_import_recipe_norms.sql` (+ undo) = hàm nhập `fn_import_recipe_norms(jsonb, dry_run default true)`. Local: `node scripts/test-recipe-norms-import-local.mjs` ĐẠT 15/15, ĐỎ khi gỡ hàm; `npm run check:migrations` đạt; `/kiem-migration`: AN TOÀN ĐỂ ÁP. CHƯA áp production (production ở 20261216150000).
- Anh đã trả lời Q1-Q7 "theo đề xuất" (docs/KE_HOACH_NHAP_DINH_MUC.md mục 7).

## ĐANG DỞ
- Không có file dở; cây làm việc sạch trước khi ghi file này.

## BƯỚC TIẾP
- Anh gõ `áp prod 20261216160000` (hoặc bỏ qua), rồi làm bước 3: màn hình tải xlsx -> xem trước -> báo lỗi từng dòng -> gọi `fn_import_recipe_norms`. Đọc trước `src/features/dishes/DishBomManager.tsx` và `WeeklyOrderPanel.tsx` để biết gắn vào đâu (docs/KE_HOACH_NHAP_DINH_MUC.md:76).

## CHƯA XÁC MINH
- Chưa chạy hàm nhập với file V5 thật, chưa dry-run trên production.
- Hàm chưa tạo dòng `dishes` trỏ `hnm_dishes`, nên BOM nhập chưa dùng được cho xuất kho bệnh lý (kế hoạch Q4).
- Quy tắc chặn mã `FB/RT/MD` chưa làm: mã `hnm_ingredients` trên production không có tiền tố RM/AC/FB.
- Số 110/78 của anh lệch số em đếm 119/87, chưa rõ vì sao. Chưa so bản V5 cũ (`BEP BENH LY\`) với bản mới.
- Test `test-stock-rpc-idempotency-local` lỗi Node một lần rồi đạt 3 lần chạy lại, chưa rõ nguyên nhân.
- Backup chưa nén/mã hoá; chưa mẻ bệnh lý thật nào chạy trên production.

## ANH PHẢI LÀM
1. Nói cách phân biệt nguyên liệu bếp (`RM/AC`) với hàng bán lẻ (`FB/RT/MD`) trong `hnm_ingredients`.
2. Khi sẵn sàng áp hàm nhập: gõ `áp prod 20261216160000` (backup trong ngày `C:\HNM_Backups\2026-12-16-truoc-150000`).
3. Bếp trưởng: chốt Q3 (nhãn `TĐ1..4`, `DD03-TĐ1..7`, `Sheet1` là thứ nào) và Q5 (13 dòng `DOI_CHIEU`).
