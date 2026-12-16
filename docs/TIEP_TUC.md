# TIẾP TỤC (cập nhật 2026-12-16, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Trước phiên này: 050000-080000 (PIN), 100000 (`fn_transfer_stock` chống trùng) đã áp production (T-0166, T-0170). Bản chính Vercel `dpl_4K1ZzU6asieZgVntChnsFAbouuim` (commit `8f74833e`), anh đã Promote.
- T-0171 (commit `c81b17e4`): test gọi trùng/đồng thời `node scripts/test-kiosk-stocktake-idempotency-local.mjs`: 3 hàm kiosk, `fn_create_issues_from_allocation`, duyệt kiểm kê đều KHÔNG nhân đôi (7/7 đạt trên local).
- Phát hiện lỗi do 080000: `fn_kiosk_confirm_ward_handover` luôn ném `COURIER_CODE_INVALID`. Sửa bằng `20261216110000_fix_kiosk_ward_handover_after_pin.sql` (+ undo ở `docs/rollback/`). ĐÃ ÁP production theo lệnh `áp prod 20261216110000`; kiểm bằng `node scripts/dbread.mjs`: thân hàm không còn gọi `verify_and_confirm_ward_handover(`, `schema_migrations` max = 20261216110000. Ghi LEDGER T-0171.
- Lệnh đã chạy: `npm run check:migrations` đạt; hook pre-commit `lint-critical` qua.

## ĐANG DỞ
- Không có file dở, cây làm việc sạch.

## BƯỚC TIẾP
- `fn_prepare_therapeutic_orders_bom_fefo`: chạy lại test đồng thời có sẵn `supabase/tests/therapeutic-bom-fefo-concurrent-first.sql` / `-second.sql` (chưa chạy lại). Sau đó việc non-prod kế trong `docs/ROADMAP_VAN_HANH.md` (P1a idempotency xong thì sang P3 thanh tiêu đề điện thoại, dòng 68; test quyền theo đường dẫn, dòng 44).

## CHƯA XÁC MINH
- Bàn giao khoa bằng kiosk thật trên production (chỉ test local).
- Chưa `/review-ca-vang` cho migration 110000.
- Đăng nhập thật và vào ca PIN trên bản chính; `fn_transfer_stock` chưa gọi thật trên production.
- `install-backup-schedule.ps1` chưa kiểm cú pháp; backup 16/12 chưa mã hoá.
- Ghi chú nhẹ: mã phiếu xuất `PX-<khoa>-<giây>` có thể trùng khi hai phiếu cùng khoa trong 1 giây (báo lỗi, không hỏng dữ liệu).

## ANH PHẢI LÀM
1. Thử bàn giao khoa bằng kiosk trên bản chính (client đã gọi đúng RPC, chỉ hàm DB đổi), báo em kết quả.
2. Cài lịch backup: `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1` (đọc kế hoạch rồi thêm `-Install`).
3. Quyết định đợt 1: điểm pilot, ngưỡng P4, kênh báo lỗi, thiết bị, danh sách người dùng.
