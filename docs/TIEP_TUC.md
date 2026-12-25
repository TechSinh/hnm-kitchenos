# TIẾP TỤC (cập nhật 2026-12-25, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- T-0230: anh báo ký biên bản giao hàng "Ok rồi".
- T-0231/T-0232: màn `/import` bắt buộc số lô (`acf19308`), đã lên production.
- T-0233: bản vá quyền đơn mua + nút xoá chỉ ADMIN (`d8226755`); `node supabase/tests/purchase-order-write-roles-pglite.mjs` PASS, `npm run qa:fast` 5/5 XANH.
- T-0234: phát hiện `p_manage_po` bị gỡ trên production giữa phiên (không phải phiên này), chưa rõ ai.
- T-0235: áp production `20261225130000` theo lệnh `áp prod` (MCP `execute_sql`), đã kiểm policy + version (`e45b4e8b`).
- T-0236: anh Promote, production chạy `e45b4e8b` (kiểm bằng Vercel `get_deployment`) (`9125701f`).

## ĐANG DỞ
- Không có.

## BƯỚC TIẾP
- Soạn migration mới (CHƯA áp) siết quyền ghi 3 bảng `sales_transaction_items`, `hnm_hospital_invoice_items`, `hnm_purchase_order_items` (docs/LEDGER.md, T-0234). Đọc `pg_policies` production và chỗ ghi trong `src` trước; vai lấy theo policy bảng cha. Mẫu: `supabase/migrations/20261225130000_purchase_order_write_roles.sql`.

## CHƯA XÁC MINH
- Chưa tạo/duyệt đơn mua bằng tài khoản thật; chưa mở màn `/po`, `/import` trên trình duyệt (phiên cloud).
- Chưa thử từng vai trên production; `20261225130000` chưa chạy `/kiem-migration` đầy đủ.
- Chưa biết ai gỡ `p_manage_po`, `deny_delete_po` trước khi áp.
- Lần anh thử màn chặn số lô là trước khi production có bản mới.
- Mặc định chờ anh xác nhận: số lô bắt buộc; xoá biên bản chỉ ADMIN/MANAGER (docs/CHO_ANH.md).

## ANH PHẢI LÀM
1. Tài khoản FINANCE: vào `/po`, tạo thử một đơn, lỗi thì chụp màn hình.
2. Vào `/import`: điền đủ, để trống số lô, lưu: phải bị chặn.
