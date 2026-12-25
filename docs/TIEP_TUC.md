# TIẾP TỤC (cập nhật 2026-12-25, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (đã push, HEAD `ea2bf0ad`)
- T-0212/T-0213 (`6a0902f7`): anh duyệt, bản nháp sửa `fn_create_dish_bom` (lỗi `varchar = uuid`, bỏ qua khóa idempotent) thành migration `supabase/migrations/20261218100000_fix_create_dish_bom_type_idempotent.sql`, undo ở `docs/rollback/`. `node scripts/test-create-dish-bom-local.mjs` ĐẠT, `check:migrations` exit 0, `/kiem-migration`: CẦN BACKUP TRƯỚC (nội dung an toàn). CHƯA áp production.
- T-0214 (`5d960a45`): 2 test FEFO (`supabase/tests/pos-fefo-deduction.test.mjs`, `pos-fefo-text-draft.test.mjs`) đặt cứng hạn lô `2026-12-20` nên đỏ từ 20/12 và chặn push; đổi sang `current_date + 5/12`. `qa:fast` 5/5 XANH.
- T-0215: ÁP PRODUCTION `20261217090000_import_norms_create_dishes_row.sql` (anh gõ `áp prod 20261217090000`). `supabase db query --remote --yes -f`, rồi `supabase migration repair --remote --yes --status applied 20261217090000`; `dbread` xác nhận.
- T-0216 (`ea2bf0ad`): ÁP PRODUCTION `20261217100000_spice_stock_unit_gram.sql` (anh gõ `áp prod 20261217100000`, bỏ backup). `dbread` sau áp: max version `20261217100000`, 0 dòng gia vị còn kg, 28 dòng `g`, 0 tồn.
- Production đang ở version `20261217100000`. Còn 8 file chưa áp: `20261217110000`, `120000`, `130000`, `140000`, `150000`, `160000`, `170000`, `180000` và `20261218100000`.

## ĐANG DỞ
- Không có. Cây làm việc sạch, khớp `origin`. DB local giữ bản nháp T-0208 và migration T-0212 đã áp.

## BƯỚC TIẾP
- Chạy `/kiem-migration 20261217110000_requisition_alloc_kg_g_units.sql`, rồi chờ anh gõ `áp prod 20261217110000` (mỗi lần một file, đúng thứ tự timestamp). Ghi chú ở `docs/LEDGER.md` (dòng T-0189).

## CHƯA XÁC MINH
- Không có backup hôm nay (25/12); bản mới nhất `C:\HNM_Backups\2026-12-17-truoc-1200`, chưa thử khôi phục.
- Không có ảnh chụp 28 dòng gia vị trước khi đổi sang `g`: undo `docs/rollback/20261217100000_spice_stock_unit_gram.undo.sql` không khôi phục chính xác (đơn vị `kg` thành `Kg`, giá lệch tới ~5 đ/Kg ở 14 dòng).
- Chưa gọi `fn_import_recipe_norms` hay `fn_create_dish_bom` bản mới trên production; chưa mở giao diện production sau khi đổi sang `g`.
- Chưa rà các test khác có ngày cứng (chỉ sửa 2 file FEFO).
- Việc đối chiếu mã vạch: bản kế toán điền chưa có trong `C:\Users\ANH SINH RAU\tmp\MA VACH DUET\`, chưa làm.

## ANH PHẢI LÀM
1. Muốn áp file kế tiếp: gõ `áp prod 20261217110000` (mỗi lần một file). Đừng deploy Vercel trước khi áp xong các migration đơn vị g/kg và migration số suất.
2. Nên chạy `scripts/backup-prod.ps1` trước các file tiếp theo (anh đã bỏ qua ở 2 file vừa rồi).
3. Duyệt ma trận T-0204; trả lời T-0208 (giờ chốt, vai dinh dưỡng viên, gộp `/meal-adjustment`) và T-0205 (vai ghi biên bản bàn giao) ở đầu `docs/CHO_ANH.md`.
4. Cho biết món nào dùng nguyên liệu tính chai, gói hoặc hộp.
5. Mã vạch: chép bản kế toán điền vào `C:\Users\ANH SINH RAU\tmp\MA VACH DUET\` rồi nhắn "có file".
