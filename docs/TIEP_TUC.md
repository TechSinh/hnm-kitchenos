# TIẾP TỤC (cập nhật 2026-12-18, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (phiên này, đã push, HEAD `0c3506fe`)
- T-0205 (`e3cb6fe7`): rà chỉ đọc bằng `node scripts/dbread.mjs`: BOM production trống (`hnm_dish_bom`, `hnm_bom_versions` = 0 dòng); quyền cột `staff`/`hnm_staff_profiles` không có cột lương; 6 policy `hnm_handover_slips` đều mở cho mọi tài khoản đăng nhập ghi.
- T-0206/T-0207 (`cac60513`): thêm 30 phép thử 2 view KPI vào `scripts/test-restrict-money-read-local.mjs` (tổng 100, ĐẠT). Đính chính: view không rỗng, vai ngoài ma trận thấy kỳ nhưng đếm/tổng = 0. BOM nhập tay: nguyên liệu `kg` lưu gam, `unit='g'` (`bomUnit` ở `src/features/dishes/weeklyOrder.ts`, dùng ở `DishBomManager.tsx`); `npx vitest run src/features/dishes` 22 đạt.
- T-0208 (`eef207d2`): phác thảo màn số suất theo khoa. BẢN NHÁP `docs/drafts-migration-hermes/20261218090000_ward_meal_count_log.sql` (+ undo); màn `/ward-meal-counts` (`src/features/clinical-meals/WardMealCounts.jsx`), menu "Số suất theo khoa". `node scripts/test-ward-meal-count-local.mjs` ĐẠT.
- T-0209 (`d85dbcda`, `1d6e4c64`): nút "Sao chép gửi bếp", báo rõ khi bảng chưa có; test đổi thành `wardMealCounts.test.js` (4 đạt, trước đó vitest không chạy file `.mjs`).
- T-0210 (`0c3506fe`): `get_kpi_payroll_preview` anon không execute, authenticated có (`dbread`).
- Lệnh đạt: `typecheck`, `lint-critical`, `qa:fast` 5/5 XANH (sau T-0209).
- Production vẫn ở version `20261216160000`; còn 10 file chưa áp từ `20261217090000` đến `180000`. Hai bản nháp (T-0204, T-0208) chưa phải migration.

## ĐANG DỞ
- Không có. Cây làm việc sạch, không có commit chưa push.

## BƯỚC TIẾP
- (T-0211 đã mở và thử màn số suất bằng Playwright, xem LEDGER.) Vite dev đang chạy cổng 5174 từ `node scripts/dev-local.mjs --keep` (cờ `--keep` giữ schema local, không xóa bảng nháp).
- Soạn BẢN NHÁP siết `hnm_handover_slips` theo phương án khuyên dùng (ghi rõ chờ anh sửa); chưa biết vai nào được ghi nên chỉ là bản nháp.

## CHƯA XÁC MINH
- Chưa mở màn tạo BOM trên trình duyệt; màn số suất và nút sao chép đã thử (T-0211), nhưng chưa thử nhãn SAU CHỐT trên giao diện.
- Giờ chốt 16:30 hôm trước và vai ghi (ADMIN/MANAGER/CHEF/BEP/QA) là mặc định em chọn; số suất chưa nối với y lệnh bệnh nhân.
- BOM nhập tay chưa gửi `weigh_state` (Excel bắt buộc).
- Chưa gọi thử `get_kpi_payroll_preview` bằng từng vai; KETOAN đọc quỹ nhưng không đọc điểm từng người theo ma trận T-0204.
- Backup `2026-12-17-truoc-1200` chưa thử khôi phục.

## ANH PHẢI LÀM
1. Duyệt ma trận T-0204 ở đầu `docs/CHO_ANH.md`.
2. Trả lời T-0208 (giờ chốt, vai dinh dưỡng viên, gộp `/meal-adjustment` hay không) và T-0205 (vai được ghi biên bản bàn giao).
3. Cho biết món nào dùng nguyên liệu tính chai/gói/hộp.
4. Gõ `áp prod 20261217090000` khi muốn áp file kế tiếp (mỗi lần một file). Đừng deploy Vercel trước khi áp migration số suất, vì mục menu mới sẽ báo lỗi.
