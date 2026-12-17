# TIẾP TỤC (cập nhật 2026-12-17, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- T-0183 (`70837710`, `929ef9c0`): màn hình tải xlsx V5 ở `/dishes-bom`: `src/features/dishes/RecipeNormsImport.tsx`, `recipeNormsExcel.ts`. Tên khớp đúng 1 mã tự nhận, còn lại người duyệt chọn; xem trước bằng dry-run của `fn_import_recipe_norms`, lỗi theo số dòng; Lưu = BOM nháp. Không chặn mã theo tiền tố RM/FB (anh chưa nói cách phân biệt).
- T-0184 (`dd60a76c`, `5964f45e`): đọc thêm sheet GIA (chỉ dòng có Giá NCC mới + Từ ngày) và CAN_THU; sheet thiếu chỉ là cảnh báo, không chặn. Hai file V5 thật đọc ra 0 dòng giá, 0 dòng cân (chỉ có giá tạm).
- T-0185 (`bbda0f41`, `4dcbea48`): migration `20261217090000_import_norms_create_dishes_row.sql` (+ undo ở `docs/rollback/`): món Bệnh lý khi lưu có thêm dòng `dishes` (dish_id = hnm_dishes.id) để xuất kho bệnh lý đọc được BOM nhập. `/kiem-migration`: CẦN BACKUP TRƯỚC.
- T-0186 (`e7d745a8`): `node scripts/restore-check-local.mjs C:/HNM_Backups/2026-12-16-truoc-150000` ĐẠT 264/264 bảng khớp số dòng.
- Lệnh đã chạy đạt: `npx vitest run src/features/dishes/recipeNormsExcel.test.ts` 5/5; `npm run test` 129; `node scripts/test-recipe-norms-import-local.mjs` đạt (ĐỎ khi áp undo); `node scripts/test-therapeutic-hnm-export-local.mjs` đạt; `npm run check:migrations` đạt; `npm run typecheck`, `npm run lint-critical` sạch; `npm run qa:fast` 5/5 XANH.
- Đã push tới `e7d745a8`. Production ở version 20261216150000.

## ĐANG DỞ
- Không có file dở; cây làm việc sạch trước khi ghi file này.
- Vite local (`npm run dev:local -- --keep`) có thể còn chạy ở cổng 5174.

## BƯỚC TIẾP
- Nếu anh gõ `áp prod 20261216160000`: backup mới -> áp một file -> `migration repair` -> `node scripts/dbread.mjs` kiểm -> ghi LEDGER; rồi lặp với `20261217090000`.
- Nếu chưa: lấy việc non-prod kế trong `docs/ROADMAP_VAN_HANH.md:49` (P5: lịch backup) hoặc `:57` (P1a: script xoá dữ liệu thử chạy trên local, chưa chốt phạm vi).

## CHƯA XÁC MINH
- Backup hôm nay chưa có: lệnh `scripts/backup-prod.ps1 -SkipZip -Date 2026-12-17-truoc-160000` bị bộ phân loại quyền của phiên chặn, em không thử vòng. Bản mới nhất `2026-12-16-truoc-150000`, chưa rõ có ghi dữ liệu sau đó không.
- Chưa bấm thử màn hình nhập trên trình duyệt; chưa Lưu thật bằng file có giá/cân thật; chưa chạy xuất kho bệnh lý đầu-cuối với BOM vừa nhập.
- Bảng `dishes` trên production chưa đọc. `price_basis` (cột F của GIA) chưa nhập; NCC lưu dạng chữ tên.
- Số 110/78 của anh lệch số em đếm 119/87; test `test-stock-rpc-idempotency-local` từng lỗi Node một lần.

## ANH PHẢI LÀM
1. Cho phép em chạy backup, hoặc dán vào PowerShell: `.\scripts\backup-prod.ps1 -SkipZip -Date 2026-12-17-truoc-160000` (xong khi có thư mục đó trong `C:\HNM_Backups`).
2. Gõ lần lượt `áp prod 20261216160000`, rồi `áp prod 20261217090000` khi sẵn sàng.
3. Nói cách phân biệt `RM/AC` với `FB/RT/MD` trong `hnm_ingredients`.
4. Bếp trưởng: chốt Q3 (nhãn `TĐ1..4`, `DD03-TĐ1..7`, `Sheet1`) và Q5 (13 dòng `DOI_CHIEU`); các bếp điền xong thì tải file lại vào màn hình.
