# TIẾP TỤC (cập nhật 2026-12-16, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Đã ÁP PRODUCTION (anh duyệt, T-0166): 050000, 060000, 070000, 080000 (PIN); 040000 có sẵn. Backup `C:\HNM_Backups\2026-12-16` (không zip), `restore-check-local` 264/264. Xoá dữ liệu thử nhóm A: bỏ qua vì 31 bảng đều 0 dòng.
- Gộp `menu-reform-preview` vào `ci-qa-gate-verify`, push; anh đã Promote `dpl_CfAKotCHmw6q6tUp9BpuExXBKkoa` (commit `c5f2ca48`) lên bản chính (T-0167, T-0168).
- T-0169 (`3cd2d979`): `fn_transfer_stock` không chống trùng → migration `20261216100000_fn_transfer_stock_idempotency.sql` + undo + client `WarehouseTransfer.jsx` truyền khoá + test local 8/8 (`node scripts/test-stock-rpc-idempotency-local.mjs`). `qa:fast` 5/5 XANH.

## ĐANG DỞ
- Không có file dở. `100000` CHƯA áp production.

## BƯỚC TIẾP
- Test gọi trùng còn lại (mở rộng `scripts/test-stock-rpc-idempotency-local.mjs`): 3 hàm kiosk (`fn_kiosk_warehouse_receive_batch`, `fn_kiosk_warehouse_confirm_issue`, `fn_kiosk_confirm_ward_handover`), kiểm kê, `fn_create_issues_from_allocation`, `fn_prepare_therapeutic_orders_bom_fefo`. Rồi bản nháp xoá `password_hash` cũ ở `docs/drafts-migration-hermes/` (chỉ khi mọi người đã vào ca lại bằng PIN).

## CHƯA XÁC MINH
- Đăng nhập thật và vào ca PIN trên bản chính; RPC bằng tài khoản từng vai trên production.
- `100000`: chưa `/kiem-migration`; thân hàm production chưa so với repo.
- `install-backup-schedule.ps1` chưa kiểm cú pháp. Backup 16/12 chưa mã hoá.

## ANH PHẢI LÀM
1. Thử vào ca giao hàng/bếp bằng mật khẩu cũ trên bản chính, báo em kết quả.
2. Muốn sửa lỗi chuyển kho trùng: gõ `áp prod 20261216100000` (áp TRƯỚC, rồi mới Promote bản có client mới; bản đang chạy chưa gửi khoá nên vẫn dùng được hàm cũ 5 tham số cho đến lúc áp... lưu ý: sau khi áp, lời gọi cũ 5 tham số vẫn chạy nhờ DEFAULT).
3. Cài lịch backup: `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1` (đọc kế hoạch rồi thêm `-Install`).
4. Quyết định đợt 1: điểm pilot, ngưỡng P4, kênh báo lỗi, thiết bị, danh sách người dùng.
