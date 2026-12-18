# TIẾP TỤC (cập nhật 2026-12-18, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (đã push, HEAD `09fce7c5`)
- T-0205 đến T-0211 (phiên trước): xem `docs/LEDGER.md`. Màn `/ward-meal-counts` và bản nháp T-0208 đã có.
- T-0212 (`60a2078c`, `09fce7c5`): thử trình duyệt local bằng Playwright (Vite cổng 5174):
  - `/ward-meal-counts`: CHEF và QA ghi được, thấy nhãn SAU CHỐT (chọn ngày hôm nay), nút sao chép đúng văn bản. COURIER đọc được, ghi bị 403, hiện "Không có quyền ghi số suất". WAREHOUSE và CASHIER bị route chặn.
  - `/dishes-bom`: chọn nguyên liệu kg nhập 150 hiện nhãn `g`.
- LỖI THẬT: `fn_create_dish_bom(uuid,jsonb,text)` so `hnm_bom_versions.dish_id` (varchar) với uuid, luôn lỗi `character varying = uuid`, nên BOM nhập tay chưa từng tạo được trên production (`dbread` đọc định nghĩa hàm và kiểu cột). Hàm cũng bỏ qua `p_idempotency_key`.
- BẢN NHÁP sửa (chưa phải migration): `docs/drafts-migration-hermes/20261218100000_fix_create_dish_bom_type_idempotent.sql` (+ `.undo.sql`).
- Lệnh đạt: `node scripts/test-create-dish-bom-local.mjs` (ĐỎ trước vá, sau vá đạt cả ca đồng thời và phân quyền), `npm run qa:fast` 5/5 XANH.
- Production vẫn ở version `20261216160000`; còn 10 file chưa áp từ `20261217090000` đến `180000`.

## ĐANG DỞ
- Không có. Cây làm việc sạch. Vite dev (cổng 5174) có thể còn chạy do `dev-local.mjs --keep`. DB local đang giữ bản nháp T-0208 và T-0212 đã áp.

## BƯỚC TIẾP
- Việc kế tiếp chờ anh duyệt. Sau khi anh duyệt T-0212: chuyển bản nháp thành migration trong `supabase/migrations/` (timestamp lớn hơn `20261217180000`), chạy `/kiem-migration`. Ghi chú ở `docs/CHO_ANH.md:3`.

## CHƯA XÁC MINH
- Chưa bấm "duyệt BOM" (`fn_approve_dish_bom`) trên giao diện; chưa gọi hàm sửa trên production.
- BOM nhập tay chưa gửi `weigh_state` (Excel bắt buộc).
- DB local cho `anon` execute `fn_create_dish_bom`, production thì không (bản nháp không đổi quyền).
- Chưa đọc kỹ `scripts/backup-prod.ps1` và `scripts/install-backup-schedule.ps1`; backup `2026-12-17-truoc-1200` chưa thử khôi phục.
- Giờ chốt 16:30 và vai ghi số suất (ADMIN/MANAGER/CHEF/BEP/QA) là mặc định em chọn; số suất chưa nối với y lệnh bệnh nhân.
- Tin từ phiên khác nhờ soạn CORS `ALLOWED_ORIGIN` và sao lưu mã hoá: em không soạn lại vì đã có `docs/TRIEN_KHAI_SANG.md:38-40` (anh quyết bỏ ở T-0052) và 2 script sao lưu.

## ANH PHẢI LÀM
1. Duyệt bản nháp T-0212 (đầu `docs/CHO_ANH.md`): trả lời "ok" để em chuyển thành migration.
2. Duyệt ma trận T-0204; trả lời T-0208 (giờ chốt, vai dinh dưỡng viên, gộp `/meal-adjustment`) và T-0205 (vai ghi biên bản bàn giao).
3. Cho biết món nào dùng nguyên liệu tính chai, gói hoặc hộp.
4. Gõ `áp prod 20261217090000` khi muốn áp file kế tiếp (mỗi lần một file). Đừng deploy Vercel trước khi áp migration số suất.
5. Xem thử: `http://localhost:5174/dishes-bom` hoặc `/ward-meal-counts` (đăng nhập `admin@local.test`, mật khẩu `Local#Preview1`). Server tắt thì chạy `node scripts/dev-local.mjs --keep`.
