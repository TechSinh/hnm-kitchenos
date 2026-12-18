# TIẾP TỤC (cập nhật 2026-12-18, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (đã push, HEAD `b93b5fdd`)
- T-0205 (`e3cb6fe7`): rà chỉ đọc bằng `node scripts/dbread.mjs`: BOM production trống (`hnm_dish_bom`, `hnm_bom_versions` = 0 dòng); 6 policy `hnm_handover_slips` đều mở cho mọi tài khoản đăng nhập ghi.
- T-0206/T-0207 (`cac60513`): thêm 30 phép thử 2 view KPI vào `scripts/test-restrict-money-read-local.mjs` (tổng 100, ĐẠT). BOM nhập tay: nguyên liệu `kg` lưu gam, `unit='g'` (`bomUnit` ở `src/features/dishes/weeklyOrder.ts`, dùng ở `DishBomManager.tsx`); `npx vitest run src/features/dishes` 22 đạt.
- T-0208/T-0209 (`eef207d2`, `d85dbcda`): màn số suất theo khoa `/ward-meal-counts` (`src/features/clinical-meals/WardMealCounts.jsx`) + BẢN NHÁP `docs/drafts-migration-hermes/20261218090000_ward_meal_count_log.sql` (+ undo); nút "Sao chép gửi bếp". `node scripts/test-ward-meal-count-local.mjs` ĐẠT.
- T-0210 (`0c3506fe`): `get_kpi_payroll_preview` anon không execute, authenticated có (`dbread`).
- T-0211 (`b93b5fdd`): mở thử màn số suất bằng Playwright trên Vite local cổng 5174 (`node scripts/dev-local.mjs --keep`, đăng nhập `admin@local.test`). Tìm và sửa lỗi import trùng tên khác hoa thường (`wardMealCounts.mjs` đổi thành `wardCountSummary.mjs`). Thử thêm 5, hủy 2 ra 3, nút sao chép đúng văn bản, console 0 lỗi.
- Lệnh đạt: `typecheck`, `lint-critical`, `qa:fast` 5/5 XANH, `npx vitest run src/features/clinical-meals/wardCountSummary.test.js` 4 đạt.
- Production vẫn ở version `20261216160000`; còn 10 file chưa áp từ `20261217090000` đến `180000`. Bản nháp T-0204 và T-0208 chưa phải migration.

## ĐANG DỞ
- Không có. Cây làm việc sạch. Vite dev (cổng 5174) có thể còn chạy, do em bật bằng `dev-local.mjs --keep`.

## BƯỚC TIẾP
- Không còn việc local nào mà không cần anh quyết. Việc kế tiếp phụ thuộc câu trả lời của anh: duyệt ma trận T-0204 (đầu `docs/CHO_ANH.md`) rồi chuyển bản nháp thành migration và chạy `/kiem-migration`; hoặc soạn bản nháp siết `hnm_handover_slips` khi anh nêu vai được ghi biên bản.

## CHƯA XÁC MINH
- Nhãn SAU CHỐT trên giao diện số suất (chỉ thử ngày trước giờ chốt), chỉ thử vai ADMIN; màn tạo BOM nhập tay chưa mở trên trình duyệt.
- Giờ chốt 16:30 hôm trước và vai ghi (ADMIN/MANAGER/CHEF/BEP/QA) là mặc định em chọn; số suất chưa nối với y lệnh bệnh nhân.
- BOM nhập tay chưa gửi `weigh_state` (Excel bắt buộc).
- Chưa gọi thử `get_kpi_payroll_preview` bằng từng vai.
- Backup `2026-12-17-truoc-1200` chưa thử khôi phục.

## ANH PHẢI LÀM
1. Xem màn: `http://localhost:5174/ward-meal-counts` (đăng nhập `admin@local.test`, mật khẩu `Local#Preview1`). Nếu server tắt, chạy `node scripts/dev-local.mjs --keep` trong thư mục dự án.
2. Duyệt ma trận T-0204 ở đầu `docs/CHO_ANH.md`.
3. Trả lời T-0208 (giờ chốt, vai dinh dưỡng viên, gộp `/meal-adjustment` hay không) và T-0205 (vai được ghi biên bản bàn giao).
4. Cho biết món nào dùng nguyên liệu tính chai/gói/hộp.
5. Gõ `áp prod 20261217090000` khi muốn áp file kế tiếp (mỗi lần một file). Đừng deploy Vercel trước khi áp migration số suất, vì mục menu mới sẽ báo lỗi.
