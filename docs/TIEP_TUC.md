# TIẾP TỤC (cập nhật 2026-12-16, nhánh `menu-reform-preview`)

## ĐÃ XONG (đã commit; chưa áp production, chưa deploy)
- T-0152..T-0160: xem LEDGER (quyền đọc, PIN, test menu-route, lịch backup, script xoá dữ liệu thử).
- `3b9a7b86`: thêm mục "CHẾ ĐỘ TỰ CHẠY ROADMAP" vào `CLAUDE.md` (làm lần lượt việc non-prod, không hỏi ok từng giai đoạn).
- T-0161 (`6bb796f0`) + T-0162 (`4cc9e5b6`) + T-0163 (`b6c8f135`): rà idempotency 13 RPC ghi kho; `scripts/test-stock-rpc-idempotency-local.mjs` ĐẠT 6/6 trên Supabase local (xuất kho, hủy phiếu, nhập kho: gọi trùng và đồng thời). Đính chính: `fn_consume_batch` không có execute cho anon/authenticated trên production (`dbread.mjs`), không cần migration.
- T-0164 (`0a7d3082`): thanh tiêu đề điện thoại hiện tên trang (`src/layouts/MainLayout.tsx`) + `src/config/menuTitles.test.ts`. `npm run typecheck` sạch, `npm run qa:fast` 5/5 XANH, Playwright 390x844 với admin local.
- T-0165 (`6384c7eb`): `docs/TO_HUONG_DAN_1_TRANG.md` (nháp tờ 1 trang theo vai).
- Phạm vi xoá dữ liệu thử: mặc định nhóm A, ghi vào `docs/CHO_ANH.md`; chưa áp prod.

## ĐANG DỞ
- Không có file code dở (`git status --short` sạch trước khi ghi file này).

## BƯỚC TIẾP
- Còn việc non-prod của P1a: test gọi trùng cho `fn_transfer_stock`, 3 hàm kiosk, kiểm kê, `fn_create_issues_from_allocation`, `fn_prepare_therapeutic_orders_bom_fefo` (mở rộng `scripts/test-stock-rpc-idempotency-local.mjs`). Rồi soạn bản nháp xoá `password_hash` cũ ở `docs/drafts-migration-hermes/` (chỉ sau khi mọi người đăng nhập lại). P2/P1b cần `/dac-ta` và quyết định nghiệp vụ đợt 2: chưa bắt đầu.

## CHƯA XÁC MINH
- `install-backup-schedule.ps1` chưa kiểm cú pháp (lệnh PowerShell bị hệ thống chặn).
- Test idempotency chạy trên local, không phải production; 5 nhóm hàm còn lại chưa thử.
- Tên trang trên iPhone thật; mới thử vai admin.
- Mọi migration chưa áp production; số dòng production hôm nay; pgcrypto trên production.

## ANH PHẢI LÀM (theo thứ tự)
1. Chạy `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1` (chỉ in kế hoạch); đọc rồi thêm `-Install`.
2. Backup production hôm nay (`scripts\backup-prod.ps1`), rồi `node scripts/restore-check-local.mjs`.
3. Gõ `áp prod 20261216050000`, kiểm; `áp prod 20261216060000`; `áp prod 20261216070000` (mỗi lần một file).
4. `20261216080000` (PIN): áp ngoài giờ giao hàng và deploy client mới ngay sau.
5. Duyệt `docs/XOA_DU_LIEU_THU.md` (nhóm A mặc định; chú ý `supplier_payables` là công nợ NCC).
6. Đưa commit T-0145 (`6ba0a74a`) sang nhánh deploy rồi deploy.
7. Xem trên iPhone thật: bật `npm run dev:tailscale`, mở `http://100.89.34.36:5175/`.
8. Chốt quyết định đợt 1: điểm pilot, 2 ngưỡng P4, kênh báo lỗi, thiết bị, danh sách người dùng.
