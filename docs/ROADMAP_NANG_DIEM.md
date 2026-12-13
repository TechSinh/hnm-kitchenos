# ROADMAP NÂNG ĐIỂM — HNM KitchenOS (mục tiêu 9+/10)

Ngày lập: 11/12/2026. Nguyên tắc: làm đúng thứ tự, mỗi bước tự xác nhận bằng test/build, không nhảy bước, không apply migration lên production khi chưa đủ kiện.

| Bước | Việc | Xong khi | Điểm kỳ vọng |
| :--- | :--- | :--- | :--- |
| 1. Gate thật | Đưa PGlite + check-migrations vào gate/CI; xóa 1 playwright config thừa; smoke nightly; warn any/unused | `node qa/gate.mjs` 6 lớp xanh, CI xanh | 5.1 → ~6 |
| 2. Pilot dữ liệu hẹp | 1 kho, 15 SKU nhóm A, 5 món; baseline + BOM duyệt + đối chiếu eShop ≥95% | Báo cáo pilot 1 trang đạt KPI | ~7.5 |
| 3. Khóa UUID + tách lương | Migrate uuid một lần (bỏ B1 text), CHECK stock, tách cột lương, HR_MANAGER, backup+restore | Migration apply trên staging xanh, restore ký nhận | ~8.5 |
| 4. Dọn UX/nợ code | Đổi tên nút nhập, vá nút chết, modal xác nhận, token cho HR, tách file >1000 dòng, type hóa lib | Gate vẫn xanh sau từng đợt nhỏ | 9+ |

## Bước 1 chi tiết (đang triển khai)
- `qa/gate.mjs`: thêm lớp `pglite` (chạy `check-migration-readiness.mjs` — file này đã tự quét mọi `*-pglite.mjs` + kiểm tên migration) và giữ lint warnings visible (bỏ `--quiet` che cảnh báo ở lớp riêng đã ghi chú).
- Xóa `playwright.config.js` (cổng 5174, lệch chuẩn 5173 đã khóa cứng trong `.ts`); giữ `playwright.config.ts`.
- Thêm workflow nightly smoke (`e2e-smoke.yml`): chỉ chạy khi browser đã cài; mặc định schedule + manual dispatch, không chặn merge hàng ngày.
- `eslint`: bật `warn` cho `@typescript-eslint/no-explicit-any` và `no-unused-vars` ở TS (hiện lint gate chỉ đếm error) — ghi số lượng để theo dõi giảm dần, không đặt error ngay để tránh vỡ hàng loạt.

## Bước 2–4
Chỉ làm sau khi Bước 1 xanh trên CI. Chi tiết pilot/lương/UX xem `PHUONG_AN_CHUNG_TDEO.md` và `HOI_DONG_5_CHUYEN_GIA_20261211.md`.
